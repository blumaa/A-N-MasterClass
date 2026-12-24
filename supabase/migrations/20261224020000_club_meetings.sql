-- G32 step 3: staff of a space (products.edit) run the meetups of their own hub groups: club
-- meetings. Same rule as channels_write (G31): community editors, or can_edit_space_group.
-- Challenges stay with the community. TS mirror: mayEdit in features/community/api/studioEvents.ts.

create function public.can_edit_meetup(target_meetup uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select public.can_edit_community(m.community_id) or public.can_edit_space_group(m.access_group_id)
    from public.meetups m where m.id = target_meetup
  ), false);
$$;

drop policy meetups_write on public.meetups;
create policy meetups_write on public.meetups for all
  using (public.can_edit_community(community_id) or public.can_edit_space_group(access_group_id))
  with check (public.can_edit_community(community_id) or public.can_edit_space_group(access_group_id));

drop policy meetup_occurrences_write on public.meetup_occurrences;
create policy meetup_occurrences_write on public.meetup_occurrences for all
  using (public.can_edit_meetup(meetup_id)) with check (public.can_edit_meetup(meetup_id));

drop policy meetup_rsvps_read on public.meetup_rsvps;
create policy meetup_rsvps_read on public.meetup_rsvps for select
  using (profile_id = auth.uid() or public.can_edit_meetup(meetup_id)
    or public.reaches_community((select m.community_id from public.meetups m where m.id = meetup_id)));

-- Join link: staff of the owning space always, too.
create or replace function public.meetup_join_url(target_meetup uuid, target_occurrence integer default 0) returns text
language sql stable security definer set search_path = '' as $$
  select m.location from public.meetups m
  cross join lateral (select public.meetup_occurrence_window(m.id, target_occurrence) as w) o
  where m.id = target_meetup and public.can_read_meetup(m.id) and o.w is not null
    and (public.reaches_community(m.community_id) or public.can_edit_space_group(m.access_group_id)
         or now() between lower(o.w) - interval '15 minutes' and upper(o.w));
$$;

-- split_meetup as in *_recurring_meetups.sql; only the permission check changed.
create or replace function public.split_meetup(target_meetup uuid, split_at integer) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  m public.meetups;
  s timestamptz;
  new_id uuid;
begin
  select * into m from public.meetups where id = target_meetup for update;
  if not found or not public.can_edit_meetup(m.id) then
    raise exception 'meetup not found' using errcode = '42501';
  end if;
  s := public.meetup_occurrence_start(m, split_at);
  if split_at < 1 or s is null then
    raise exception 'new row for relation "meetups" violates constraint "meetup_occurrence_missing"' using errcode = '23514';
  end if;
  insert into public.meetups (community_id, access_group_id, channel_id, title, description, location, time_zone,
    starts_at, ends_at, created_at, repeat_freq, repeat_every, repeat_days, repeat_count, repeat_until)
  values (m.community_id, m.access_group_id, m.channel_id, m.title, m.description, m.location, m.time_zone,
    s, s + (m.ends_at - m.starts_at), now(), m.repeat_freq, m.repeat_every,
    case when m.repeat_freq = 'weekly'
      then array(select distinct x from unnest(m.repeat_days || extract(isodow from m.starts_at at time zone m.time_zone)::integer) x order by x)
      else '{}' end,
    m.repeat_count - split_at, m.repeat_until)
  returning id into new_id;
  update public.meetup_occurrences set meetup_id = new_id, occurrence = occurrence - split_at
    where meetup_id = target_meetup and occurrence >= split_at;
  update public.meetup_rsvps set meetup_id = new_id, occurrence = occurrence - split_at
    where meetup_id = target_meetup and occurrence >= split_at;
  update public.meetups set repeat_count = split_at, repeat_until = null where id = target_meetup;
  return new_id;
end;
$$;

-- Leaving a club (or being removed) drops RSVPs to its dates that are not over yet. Fake mirror: dropRsvps.
create function public.drop_club_rsvps() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.meetup_rsvps r using public.meetups m, public.access_groups g
  where g.club_id = old.club_id and m.access_group_id = g.id and r.meetup_id = m.id
    and r.profile_id = old.profile_id
    and upper(public.meetup_occurrence_window(r.meetup_id, r.occurrence)) >= now();
  return null;
end;
$$;
revoke execute on function public.drop_club_rsvps() from public, anon, authenticated;
create trigger club_members_left after delete on public.club_members
  for each row execute function public.drop_club_rsvps();
