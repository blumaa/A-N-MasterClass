-- Organizations (G45). Platform > organization > space. Every space is in exactly one organization.
-- An organization IS a row in spaces (id = organization_id): its front page, look, community and Home hang on it.
-- A profile (name, photo, bio) belongs to one organization; the login (profiles) belongs to none.

alter table public.spaces add column organization_id uuid;

-- Rows from before: all in Discover Kinbaku, except Old-Time Fiddle (own organization, below).
update public.spaces set organization_id = (select id from public.spaces where slug = 'discover');
alter table public.spaces alter column organization_id set not null;
alter table public.spaces add constraint spaces_organization_fkey foreign key (organization_id) references public.spaces (id);
alter table public.spaces add constraint spaces_id_organization_key unique (id, organization_id);
create index spaces_organization on public.spaces (organization_id);

create or replace function public.is_hub_space(target_space uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.spaces s where s.id = target_space and s.organization_id = s.id);
$$;

create function public.space_organization(target_space uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select s.organization_id from public.spaces s where s.id = target_space;
$$;
revoke execute on function public.space_organization(uuid) from public;
grant execute on function public.space_organization(uuid) to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Profiles: one per person per organization.
-- ---------------------------------------------------------------------------
alter table public.space_profiles drop constraint space_profiles_person_fkey;
alter table public.person_profiles drop constraint person_profiles_pkey;
alter table public.person_profiles add column organization_id uuid references public.spaces (id) on delete cascade;
update public.person_profiles set organization_id = (select id from public.spaces where slug = 'discover');
alter table public.person_profiles alter column organization_id set not null;
alter table public.person_profiles add primary key (organization_id, profile_id);
create index person_profiles_profile on public.person_profiles (profile_id);

alter table public.space_profiles add column organization_id uuid;
update public.space_profiles set organization_id = (select id from public.spaces where slug = 'discover');
alter table public.space_profiles alter column organization_id set not null;
alter table public.space_profiles add constraint space_profiles_organization_fkey
  foreign key (space_id, organization_id) references public.spaces (id, organization_id) on update cascade on delete cascade;
alter table public.space_profiles add constraint space_profiles_person_fkey
  foreign key (organization_id, profile_id) references public.person_profiles (organization_id, profile_id) on delete cascade;
create index space_profiles_person on public.space_profiles (organization_id, profile_id);

-- Old app code wrote names here. Gone with this release.
drop trigger space_profiles_compat on public.space_profiles;
drop function public.space_profiles_compat();

create function public.space_profiles_organization() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.organization_id := public.space_organization(new.space_id);
  return new;
end;
$$;
revoke execute on function public.space_profiles_organization() from public, anon, authenticated;
create trigger space_profiles_organization before insert on public.space_profiles
  for each row execute function public.space_profiles_organization();

create function public.person_profiles_hub_only() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_hub_space(new.organization_id) then
    raise exception 'a profile needs an organization' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke execute on function public.person_profiles_hub_only() from public, anon, authenticated;
create trigger person_profiles_hub_only before insert or update of organization_id on public.person_profiles
  for each row execute function public.person_profiles_hub_only();

-- Everyone in an organization is on its hub: names in the community read like names in any space.
create function public.person_profiles_join_hub() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.space_profiles (space_id, profile_id) values (new.organization_id, new.profile_id) on conflict do nothing;
  return null;
end;
$$;
revoke execute on function public.person_profiles_join_hub() from public, anon, authenticated;
create trigger person_profiles_join_hub after insert on public.person_profiles
  for each row execute function public.person_profiles_join_hub();
-- Who was in Discover before this file: they stay there (Fiddle step below).
create temp table was_in_discover on commit drop as
  select sp.profile_id from public.space_profiles sp join public.spaces s on s.id = sp.space_id where s.slug = 'discover';
insert into public.space_profiles (space_id, profile_id) select organization_id, profile_id from public.person_profiles on conflict do nothing;

create function public.in_organization_of(target_organization uuid, who uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.person_profiles p where p.organization_id = target_organization and p.profile_id = who);
$$;
revoke execute on function public.in_organization_of(uuid, uuid) from public, anon, authenticated;
create function public.in_organization(target_organization uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.in_organization_of(target_organization, auth.uid());
$$;
revoke execute on function public.in_organization(uuid) from public;
grant execute on function public.in_organization(uuid) to anon, authenticated, service_role;

drop policy space_profiles_read on public.space_profiles;
create policy space_profiles_read on public.space_profiles for select
  using (profile_id = auth.uid() or public.is_space_participant(space_id) or public.is_platform_admin()
    or (public.is_hub_space(space_id) and public.in_organization(space_id)));
drop policy space_profiles_insert on public.space_profiles;
create policy space_profiles_insert on public.space_profiles for insert
  with check ((profile_id = auth.uid() and (public.is_space_participant(space_id)
      or (public.is_hub_space(space_id) and public.in_organization(space_id))))
    or public.is_platform_admin());
drop policy person_profiles_read on public.person_profiles;
create policy person_profiles_read on public.person_profiles for select
  using (profile_id = auth.uid() or public.is_platform_admin()
    or exists (select 1 from public.space_profiles sp
      where sp.profile_id = person_profiles.profile_id and sp.organization_id = person_profiles.organization_id));

create or replace function public.add_space_profile(target_space uuid, who uuid, person_name text) returns void
language sql security definer set search_path = '' as $$
  insert into public.person_profiles (organization_id, profile_id, display_name)
    values (public.space_organization(target_space), who, person_name) on conflict do nothing;
  insert into public.space_profiles (space_id, profile_id) values (target_space, who) on conflict do nothing;
$$;

-- ---------------------------------------------------------------------------
-- Community: one per organization, only for its people.
-- ---------------------------------------------------------------------------
create function public.organization_community(target_organization uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select p.id from public.products p where p.space_id = target_organization and p.kind = 'community';
$$;
revoke execute on function public.organization_community(uuid) from public, anon, authenticated;

create or replace function public.in_community_of(target_community uuid, who uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select who is not null and exists (
    select 1 from public.products c
    where c.id = target_community and c.kind = 'community' and c.status = 'published'
      and case when public.is_hub_space(c.space_id) then public.in_organization_of(c.space_id, who)
        else exists (
          select 1 from public.grants g join public.products p on p.id = g.product_id
          where p.space_id = c.space_id and g.profile_id = who and g.status = 'active'
            and (g.expires_at is null or g.expires_at > now())) end
  );
$$;

create or replace function public.is_hub_moderator_of(target_community uuid, who uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select who is not null
    and public.is_hub_space(public.product_space(target_community))
    and exists (select 1 from public.space_members m join public.spaces s on s.id = m.space_id
      where m.profile_id = who and m.role = 'owner' and s.organization_id = public.product_space(target_community));
$$;

create or replace function public.channel_moderator_ids(target_channel uuid) returns setof uuid
language sql stable security definer set search_path = '' as $$
  select distinct x.profile_id from (
    select m.profile_id from public.channels c
    join public.products p on p.id = c.community_id
    join public.spaces s on s.organization_id = p.space_id or s.id = p.space_id
    join public.space_members m on m.space_id = s.id
    where c.id = target_channel
    union
    select m.profile_id from public.channels c
    join public.access_groups a on a.id = c.access_group_id
    join public.space_members m on m.space_id = a.space_id
    where c.id = target_channel
    union
    select cm.profile_id from public.channel_moderators cm where cm.channel_id = target_channel
  ) x
  where public.can_read_channel(target_channel) and public.can_moderate_channel_of(target_channel, x.profile_id);
$$;

create or replace function public.community_roster(target_community uuid)
returns table (profile_id uuid, role text)
language sql stable security definer set search_path = '' as $$
  with c as (select p.id, p.space_id from public.products p where p.id = target_community and p.kind = 'community'),
  r as (
    select m.profile_id, m.role
    from c join public.space_members m on m.space_id = c.space_id
    where m.role = any (array['owner', 'admin']) or exists (
      select 1 from public.space_member_communities t
      where t.community_id = c.id and t.profile_id = m.profile_id)
    union all
    select g.profile_id, null
    from c join public.products p on p.space_id = c.space_id
    join public.grants g on g.product_id = p.id
    where g.status = 'active' and (g.expires_at is null or g.expires_at > now())
    union all
    select pp.profile_id, null from c join public.person_profiles pp on pp.organization_id = c.space_id
  )
  select distinct on (r.profile_id) r.profile_id, r.role from r
  where public.can_read_community(target_community)
  order by r.profile_id, r.role nulls last;
$$;

-- Checked when a group gets its community or space. A group stays when its space moves away (posts stay where written).
create or replace function public.access_groups_space_in_hub() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.space_id is not distinct from old.space_id
    and new.community_id = old.community_id and new.club_id is not distinct from old.club_id then
    return new;
  end if;
  if new.space_id is not null and not public.is_hub_space(public.product_space(new.community_id)) then
    raise exception 'space group needs the hub community' using errcode = '23514';
  end if;
  if new.space_id is not null and public.space_organization(new.space_id) <> public.product_space(new.community_id) then
    raise exception 'space group needs the community of its organization' using errcode = '23514';
  end if;
  if new.club_id is not null and not exists (
    select 1 from public.products p where p.id = new.club_id and p.kind = 'club' and p.space_id = new.space_id) then
    raise exception 'club group needs a club of its space' using errcode = '23514';
  end if;
  return new;
end;
$$;

-- A club gets a new group in each community its space moves to.
drop index public.access_groups_one_per_club;
create unique index access_groups_one_per_club on public.access_groups (community_id, club_id) where club_id is not null;

create function public.add_club_group(club uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  c public.products;
  hub uuid;
  new_group uuid;
begin
  select * into c from public.products where id = club;
  hub := public.organization_community(public.space_organization(c.space_id));
  if hub is null then
    raise exception 'a club needs the hub community' using errcode = '23514';
  end if;
  if exists (select 1 from public.access_groups a where a.community_id = hub and a.club_id = club) then
    return;
  end if;
  insert into public.access_groups (community_id, title, space_id, club_id)
    values (hub, c.title, c.space_id, c.id) returning id into new_group;
  insert into public.channels (community_id, access_group_id, title) values (hub, new_group, c.title);
end;
$$;
revoke execute on function public.add_club_group(uuid) from public, anon, authenticated;

create or replace function public.products_club_group() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.add_club_group(new.id);
  return null;
end;
$$;

-- ---------------------------------------------------------------------------
-- Who may move a space: the platform owner only.
-- ---------------------------------------------------------------------------
create function public.spaces_organization() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    if new.organization_id = old.organization_id then
      return new;
    end if;
    if auth.uid() is not null and not public.is_platform_admin() then
      raise exception 'platform admin required' using errcode = '42501';
    end if;
    if old.organization_id = old.id or new.organization_id = new.id then
      raise exception 'an organization stays an organization' using errcode = '23514';
    end if;
  end if;
  if new.organization_id <> new.id and not public.is_hub_space(new.organization_id) then
    raise exception 'a space needs an organization' using errcode = '23514';
  end if;
  if tg_op = 'UPDATE' then
    -- Its people keep their name; they stay in the old organization too.
    insert into public.person_profiles (organization_id, profile_id, display_name, avatar_path, bio)
      select new.organization_id, pp.profile_id, pp.display_name, pp.avatar_path, pp.bio
      from public.space_profiles sp
      join public.person_profiles pp on pp.organization_id = sp.organization_id and pp.profile_id = sp.profile_id
      where sp.space_id = new.id
      on conflict do nothing;
  end if;
  return new;
end;
$$;
revoke execute on function public.spaces_organization() from public, anon, authenticated;
create trigger spaces_organization before insert or update of organization_id on public.spaces
  for each row execute function public.spaces_organization();

create function public.spaces_moved() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.add_club_group(p.id) from public.products p where p.space_id = new.id and p.kind = 'club';
  return null;
end;
$$;
revoke execute on function public.spaces_moved() from public, anon, authenticated;
create trigger spaces_moved after update of organization_id on public.spaces
  for each row when (new.organization_id is distinct from old.organization_id) execute function public.spaces_moved();

-- New organization with its community. No caller check: for this file and create_organization.
create function public.new_organization(organization_slug text, organization_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  oid uuid := gen_random_uuid();
  community uuid;
begin
  insert into public.spaces (id, slug, name, status, organization_id)
    values (oid, organization_slug, organization_name, 'live', oid);
  insert into public.products (space_id, kind, slug, title, status)
    values (oid, 'community', 'community', organization_name, 'published') returning id into community;
  insert into public.channels (community_id, title) values (community, 'General');
  return oid;
end;
$$;
revoke execute on function public.new_organization(text, text) from public, anon, authenticated;

-- Platform owner makes an organization. first_space (optional) moves into it: that is "disconnect".
create function public.create_organization(organization_slug text, organization_name text, first_space uuid default null)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  oid uuid;
begin
  if not public.is_platform_admin() then
    raise exception 'platform admin required' using errcode = '42501';
  end if;
  oid := public.new_organization(organization_slug, organization_name);
  if first_space is not null then
    update public.spaces set organization_id = oid where id = first_space;
  end if;
  return oid;
end;
$$;
revoke execute on function public.create_organization(text, text, uuid) from public, anon;
grant execute on function public.create_organization(text, text, uuid) to authenticated, service_role;

-- A person asks for a space in one organization. Step 3 of G45 opens this to its admins.
drop function public.create_own_space(text, text, text);
create function public.create_own_space(target_organization uuid, space_slug text, space_name text, owner_name text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  sid uuid;
begin
  if not (public.is_creator() or public.is_platform_admin()) then
    raise exception 'creator required' using errcode = '42501';
  end if;
  insert into public.spaces (organization_id, slug, name) values (target_organization, space_slug, space_name) returning id into sid;
  insert into public.space_members (space_id, profile_id, role) values (sid, auth.uid(), 'owner');
  perform public.add_space_profile(sid, auth.uid(), owner_name);
  return sid;
end;
$$;
revoke execute on function public.create_own_space(uuid, text, text, text) from public, anon;
grant execute on function public.create_own_space(uuid, text, text, text) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Names come from the space's organization.
-- ---------------------------------------------------------------------------
create or replace function public.shared_certificate(target_space uuid, token text)
returns table (member_name text, program_title text, issued_at timestamptz, serial uuid)
language sql stable security definer set search_path = '' as $$
  select pp.display_name, p.title, c.issued_at, c.id
  from public.certificates c
  join public.products p on p.id = c.program_id
  join public.space_profiles sp on sp.space_id = p.space_id and sp.profile_id = c.profile_id
  join public.person_profiles pp on pp.organization_id = sp.organization_id and pp.profile_id = sp.profile_id
  where c.share_token = token and p.space_id = target_space and p.certificates;
$$;

create or replace function public.space_staff(target_space uuid)
returns table (profile_id uuid, role text, display_name text, email text)
language sql stable security definer set search_path = '' as $$
  select m.profile_id, m.role, coalesce(pp.display_name, pr.email::text), pr.email::text
  from public.space_members m
  join public.profiles pr on pr.id = m.profile_id
  left join public.person_profiles pp
    on pp.profile_id = m.profile_id and pp.organization_id = public.space_organization(target_space)
  where m.space_id = target_space and public.has_capability(target_space, 'staff.manage');
$$;

-- Same body; name, photo and bio of the space's organization.
CREATE OR REPLACE FUNCTION public.member_space_data(target_space uuid, target_profile uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with sp as (select public.space_product_ids(target_space) as id),
  steps as (
    select s.id from public.steps s where s.space_id = target_space
  ),
  parts as (select p.id from public.parts p where p.step_id in (select id from steps)),
  channels as (select c.id from public.channels c where c.community_id in (select id from sp))
  select jsonb_build_object(
    'account', (select jsonb_build_object('email', p.email) from public.profiles p where p.id = target_profile),
    'profile', (select to_jsonb(r) - 'profile_id' - 'organization_id' from public.person_profiles r
                join public.space_profiles s on s.profile_id = r.profile_id and s.organization_id = r.organization_id
                where s.space_id = target_space and r.profile_id = target_profile),
    'role', (select r.role from public.space_members r where r.space_id = target_space and r.profile_id = target_profile),
    'access', coalesce((select jsonb_agg(jsonb_build_object('product', pr.title, 'source', g.source, 'status', g.status,
                         'granted_at', g.granted_at, 'expires_at', g.expires_at) order by g.granted_at)
                       from public.grants g join public.products pr on pr.id = g.product_id
                       where g.profile_id = target_profile and g.product_id in (select id from sp)), '[]'),
    'orders', coalesce((select jsonb_agg(jsonb_build_object('id', o.id, 'email', o.email, 'amount_cents', o.amount_cents,
                         'currency', o.currency, 'status', o.status, 'created_at', o.created_at) order by o.created_at)
                       from public.orders o where o.space_id = target_space and o.profile_id = target_profile), '[]'),
    'subscriptions', coalesce((select jsonb_agg(to_jsonb(s) - 'profile_id' - 'space_id' order by s.created_at)
                       from public.subscriptions s where s.space_id = target_space and s.profile_id = target_profile), '[]'),
    'contact', (select to_jsonb(c) - 'space_id' - 'profile_id' from public.contacts c
                where c.space_id = target_space and c.profile_id = target_profile),
    'progress', coalesce((select jsonb_agg(jsonb_build_object('program_id', x.program_id, 'step_id', x.step_id, 'completed_at', x.completed_at) order by x.completed_at)
                       from public.step_progress x where x.profile_id = target_profile and x.step_id in (select id from steps)), '[]'),
    'video_positions', coalesce((select jsonb_agg(jsonb_build_object('part_id', v.part_id, 'seconds', v.last_position_s, 'updated_at', v.updated_at))
                       from public.video_position v where v.profile_id = target_profile and v.part_id in (select id from parts)), '[]'),
    'quiz_attempts', coalesce((select jsonb_agg(to_jsonb(q) - 'profile_id' order by q.created_at)
                       from public.quiz_attempts q where q.profile_id = target_profile and q.part_id in (select id from parts)), '[]'),
    'certificates', coalesce((select jsonb_agg(to_jsonb(c) - 'profile_id' order by c.issued_at)
                       from public.certificates c where c.profile_id = target_profile and c.program_id in (select id from sp)), '[]'),
    'posts', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'body', p.body, 'created_at', p.created_at) order by p.created_at)
                       from public.posts p where p.author_id = target_profile and p.channel_id in (select id from channels)), '[]'),
    'comments', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'on', c.target_type, 'body', c.body, 'created_at', c.created_at) order by c.created_at)
                       from public.comments c where c.space_id = target_space and c.author_id = target_profile), '[]'),
    'reactions', coalesce((select jsonb_agg(jsonb_build_object('on', r.target_type, 'target_id', r.target_id, 'emoji', r.emoji, 'created_at', r.created_at) order by r.created_at)
                       from public.reactions r where r.profile_id = target_profile and (
                         (r.target_type = 'post' and r.target_id in (select p.id from public.posts p where p.channel_id in (select id from channels)))
                         or (r.target_type = 'comment' and r.target_id in (select c.id from public.comments c where c.space_id = target_space)))), '[]'),
    'messages', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'body', m.body, 'attachment', m.attachment_name, 'created_at', m.created_at) order by m.created_at)
                       from public.messages m where m.author_id = target_profile and (
                         m.channel_id in (select id from channels)
                         or m.thread_id in (select t.id from public.dm_threads t where t.community_id in (select id from sp)))), '[]'),
    'challenge_entries', coalesce((select jsonb_agg(jsonb_build_object('challenge', ch.title, 'body', e.body, 'created_at', e.created_at) order by e.created_at)
                       from public.challenge_entries e join public.challenges ch on ch.id = e.challenge_id
                       where e.profile_id = target_profile and ch.community_id in (select id from sp)), '[]'),
    'meetup_rsvps', coalesce((select jsonb_agg(jsonb_build_object('meetup', mt.title, 'occurrence', r.occurrence, 'created_at', r.created_at) order by r.created_at)
                       from public.meetup_rsvps r join public.meetups mt on mt.id = r.meetup_id
                       where r.profile_id = target_profile and mt.community_id in (select id from sp)), '[]'),
    'points', coalesce((select jsonb_agg(jsonb_build_object('reason', l.reason, 'points', l.points, 'created_at', l.created_at) order by l.created_at)
                       from public.points_ledger l where l.profile_id = target_profile and l.community_id in (select id from sp)), '[]'),
    'coaching_sessions', coalesce((select jsonb_agg(jsonb_build_object('title', s.title, 'starts_at', s.starts_at, 'ends_at', s.ends_at,
                         'status', s.status, 'agenda', s.agenda) order by s.starts_at)
                       from public.coaching_sessions s where s.space_id = target_space and s.client_id = target_profile), '[]'),
    'notifications', coalesce((select jsonb_agg(to_jsonb(n) - 'recipient_id' - 'space_id' order by n.created_at)
                       from public.notifications n where n.space_id = target_space and n.recipient_id = target_profile), '[]'),
    'notifications_sent', coalesce((select jsonb_agg(jsonb_build_object('type', n.type, 'post_id', n.post_id, 'step_id', n.step_id, 'created_at', n.created_at) order by n.created_at, n.id)
                       from public.notifications n where n.space_id = target_space and n.actor_id = target_profile), '[]'),
    'moderation_log', coalesce((select jsonb_agg(jsonb_build_object('action', l.action, 'target_type', l.target_type, 'target_id', l.target_id, 'created_at', l.created_at) order by l.created_at, l.id)
                       from public.moderation_log l where l.actor_id = target_profile and l.community_id in (select id from sp)), '[]'),
    'post_approval_members', coalesce((select jsonb_agg(jsonb_build_object('community', pr.title) order by pr.title)
                       from public.post_approval_members a join public.products pr on pr.id = a.community_id
                       where a.profile_id = target_profile and a.community_id in (select id from sp)), '[]'),
    'push_mutes', coalesce((select jsonb_agg(jsonb_build_object('type', m.type) order by m.type)
                       from public.push_mutes m where m.space_id = target_space and m.profile_id = target_profile), '[]'),
    'push_subscriptions', coalesce((select jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'user_agent', s.user_agent) order by s.created_at, s.id)
                       from public.push_subscriptions s where s.space_id = target_space and s.profile_id = target_profile), '[]'),
    'claim_tokens', coalesce((select jsonb_agg(jsonb_build_object('expires_at', t.expires_at, 'used_at', t.used_at) order by t.expires_at)
                       from public.claim_tokens t where t.space_id = target_space and t.profile_id = target_profile), '[]'),
    'channel_members', coalesce((select jsonb_agg(jsonb_build_object('channel', c.title) order by c.title)
                       from public.channel_members cm join public.channels c on c.id = cm.channel_id
                       where cm.profile_id = target_profile and cm.channel_id in (select id from channels)), '[]'),
    'channel_moderators', coalesce((select jsonb_agg(jsonb_build_object('channel', c.title) order by c.title)
                       from public.channel_moderators cm join public.channels c on c.id = cm.channel_id
                       where cm.profile_id = target_profile and cm.channel_id in (select id from channels)), '[]'),
    'community_staff', coalesce((select jsonb_agg(jsonb_build_object('community', pr.title) order by pr.title)
                       from public.space_member_communities s join public.products pr on pr.id = s.community_id
                       where s.profile_id = target_profile and s.community_id in (select id from sp)), '[]'),
    'dm_threads', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'community', pr.title) order by t.created_at, t.id)
                       from public.dm_threads t join public.products pr on pr.id = t.community_id
                       where t.community_id in (select id from sp) and target_profile in (t.a_id, t.b_id)), '[]'),
    'dm_reads', coalesce((select jsonb_agg(jsonb_build_object('thread_id', r.thread_id, 'read_at', r.read_at) order by r.read_at, r.thread_id)
                       from public.dm_reads r join public.dm_threads t on t.id = r.thread_id
                       where r.profile_id = target_profile and t.community_id in (select id from sp)), '[]'),
    'blocks', coalesce((select jsonb_agg(jsonb_build_object('community', pr.title, 'blocked', pp.display_name) order by pr.title, pp.display_name)
                       from public.blocks b join public.products pr on pr.id = b.community_id
                       left join public.person_profiles pp on pp.profile_id = b.blocked_id
                         and pp.organization_id = public.space_organization(target_space)
                       where b.blocker_id = target_profile and b.community_id in (select id from sp)), '[]'),
    'reports', coalesce((select jsonb_agg(jsonb_build_object('target_type', r.target_type, 'target_id', r.target_id, 'reason', r.reason,
                         'status', r.status, 'created_at', r.created_at) order by r.created_at, r.id)
                       from public.reports r where r.reporter_id = target_profile and r.community_id in (select id from sp)), '[]'),
    'podcast_feeds', coalesce((select jsonb_agg(jsonb_build_object('podcast', pr.title, 'created_at', f.created_at) order by f.created_at)
                       from public.podcast_feeds f join public.products pr on pr.id = f.product_id
                       where f.profile_id = target_profile and f.product_id in (select id from sp)), '[]'),
    'clubs', coalesce((select jsonb_agg(jsonb_build_object('club', pr.title, 'joined_at', cm.joined_at,
                         'email_reminders', cm.email_reminders, 'email_messages', cm.email_messages) order by cm.joined_at)
                       from public.club_members cm join public.products pr on pr.id = cm.club_id
                       where cm.profile_id = target_profile and cm.club_id in (select id from sp)), '[]'),
    'club_reminders', coalesce((select jsonb_agg(jsonb_build_object('meeting', mt.title, 'occurrence', r.occurrence, 'sent_at', r.sent_at) order by r.sent_at, mt.title)
                       from public.club_reminders_sent r join public.meetups mt on mt.id = r.meetup_id
                       where r.profile_id = target_profile and r.club_id in (select id from sp)), '[]'),
    'club_emails_sent', coalesce((select jsonb_agg(jsonb_build_object('club', pr.title, 'subject', e.subject, 'body', e.body, 'created_at', e.created_at) order by e.created_at)
                       from public.club_emails e join public.products pr on pr.id = e.club_id
                       where e.sent_by = target_profile and e.club_id in (select id from sp)), '[]')
  );
$function$;

-- Leave the whole organization: every space of it, its community, the profile. Leaving one space keeps the profile.
-- The login stays (last_space = nothing left anywhere).
create function public.erase_member_organization(target_organization uuid, target_profile uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  s uuid;
  result jsonb;
begin
  if not public.is_hub_space(target_organization) then
    raise exception 'not an organization' using errcode = '23514';
  end if;
  if exists (select 1 from public.space_members m join public.spaces x on x.id = m.space_id
    where x.organization_id = target_organization and m.profile_id = target_profile and m.role = 'owner') then
    raise exception 'owner cannot leave the organization' using errcode = 'P0001';
  end if;
  -- Hub last: its answer says if anything is left.
  for s in select x.id from public.spaces x where x.organization_id = target_organization
    order by (x.id = target_organization) loop
    result := public.erase_member_space(s, target_profile);
  end loop;
  delete from public.person_profiles where organization_id = target_organization and profile_id = target_profile;
  return result;
end;
$$;
revoke execute on function public.erase_member_organization(uuid, uuid) from public, anon, authenticated;
grant execute on function public.erase_member_organization(uuid, uuid) to service_role;

-- ---------------------------------------------------------------------------
-- Old-Time Fiddle: own organization, own community. Its groups go with it, this one time.
-- ---------------------------------------------------------------------------
do $$
declare
  fiddle uuid := (select id from public.spaces where slug = 'fiddle');
  old_hub uuid := (select public.organization_community(id) from public.spaces where slug = 'discover');
  oid uuid;
  hub uuid;
  base int;
begin
  if fiddle is null then
    return;
  end if;
  oid := public.new_organization('old-time-fiddle', 'Old-Time Fiddle');
  hub := public.organization_community(oid);
  update public.spaces set organization_id = oid where id = fiddle;
  -- Its groups move below, so the new empty club groups go.
  delete from public.channels c using public.access_groups a where a.id = c.access_group_id and a.community_id = hub and a.club_id is not null;
  delete from public.access_groups where community_id = hub and club_id is not null;
  select coalesce(max(position), -1) + 1 into base from public.channels where community_id = hub;
  create temp table moved_groups on commit drop as
    select id from public.access_groups where community_id = old_hub and space_id = fiddle;
  update public.access_groups set community_id = hub where id in (select id from moved_groups);
  update public.channels set community_id = hub, position = base + position where access_group_id in (select id from moved_groups);
  update public.meetups set community_id = hub where access_group_id in (select id from moved_groups);
  update public.challenges set community_id = hub where access_group_id in (select id from moved_groups);
  -- People of Fiddle only: out of Discover. Kept: anyone who was in it, is in another of its spaces, or wrote there.
  delete from public.person_profiles pp
    using public.spaces d
    where d.slug = 'discover' and pp.organization_id = d.id
      and exists (select 1 from public.person_profiles f where f.organization_id = oid and f.profile_id = pp.profile_id)
      and pp.profile_id not in (select w.profile_id from was_in_discover w)
      and not exists (select 1 from public.space_profiles sp
        where sp.profile_id = pp.profile_id and sp.organization_id = d.id and sp.space_id <> d.id)
      and not exists (select 1 from public.space_members m join public.spaces x on x.id = m.space_id
        where m.profile_id = pp.profile_id and x.organization_id = d.id)
      and not exists (select 1 from public.posts p join public.channels c on c.id = p.channel_id
        where p.author_id = pp.profile_id and c.community_id = old_hub)
      and not exists (select 1 from public.comments k join public.posts p on k.target_type = 'post' and p.id = k.target_id
        join public.channels c on c.id = p.channel_id where k.author_id = pp.profile_id and c.community_id = old_hub)
      and not exists (select 1 from public.dm_threads t
        where t.community_id = old_hub and pp.profile_id in (t.a_id, t.b_id));
end;
$$;

-- ---------------------------------------------------------------------------
-- SQL tests: spaces and profiles made in a suite join Discover unless they name an organization. Undone by rollback.
-- ---------------------------------------------------------------------------
create function tests.organization_or_discover() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.organization_id := coalesce(new.organization_id, (select id from public.spaces where slug = 'discover'));
  return new;
end;
$$;
create function tests.one_organization() returns void
language sql security definer set search_path = '' as $$
  create trigger a_tests_organization before insert on public.spaces
    for each row execute function tests.organization_or_discover();
  create trigger a_tests_organization before insert on public.person_profiles
    for each row execute function tests.organization_or_discover();
$$;
revoke execute on function tests.one_organization() from public, anon, authenticated;
