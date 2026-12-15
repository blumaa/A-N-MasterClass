-- G31: one community (Discover hub). Each space gets one access group inside it.
-- Space group members: active grant in that space, or staff of that space.
-- Space group channels: moderated by that space's staff, not by owners of other spaces.

alter table public.access_groups
  add column space_id uuid references public.spaces (id) on delete cascade,
  add constraint access_groups_space_not_default check (space_id is null or not is_default);
create unique index access_groups_one_per_space on public.access_groups (community_id, space_id)
  where space_id is not null;

create function public.access_groups_space_in_hub() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.space_id is not null and not public.is_hub_space(public.product_space(new.community_id)) then
    raise exception 'space group needs the hub community' using errcode = '23514';
  end if;
  return new;
end;
$$;
create trigger access_groups_space_in_hub before insert or update on public.access_groups
  for each row execute function public.access_groups_space_in_hub();

-- Belongs to the space: active grant on one of its products, or staff.
create function public.in_space_of(target_space uuid, who uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.space_members m where m.space_id = target_space and m.profile_id = who)
    or exists (
      select 1 from public.grants g join public.products p on p.id = g.product_id
      where p.space_id = target_space and g.profile_id = who and g.status = 'active'
        and (g.expires_at is null or g.expires_at > now()));
$$;
revoke execute on function public.in_space_of(uuid, uuid) from public, anon, authenticated;

create or replace function public.member_groups_of(target_community uuid, who uuid) returns setof uuid
language sql stable security definer set search_path = '' as $$
  select public.default_group(target_community) where public.in_community_of(target_community, who)
  union
  select g.access_group_id
  from public.grants g join public.products p on p.id = g.product_id
  where p.id = target_community and p.kind = 'community' and p.status = 'published'
    and g.access_group_id is not null and g.profile_id = who and g.status = 'active'
    and (g.expires_at is null or g.expires_at > now())
  union
  select a.id from public.access_groups a
  where a.community_id = target_community and a.space_id is not null and public.in_space_of(a.space_id, who);
$$;

create or replace function public.can_moderate_channel_of(target_channel uuid, who uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((
    select (public.reaches_community_of(c.community_id, who)
            and public.has_capability_of(public.product_space(c.community_id), 'community.moderate', who))
        or (a.space_id is null
            and public.in_community_of(c.community_id, who) and public.is_hub_moderator_of(c.community_id, who))
        or (a.space_id is not null and public.has_capability_of(a.space_id, 'community.moderate', who))
        or (exists (select 1 from public.channel_moderators cm where cm.channel_id = c.id and cm.profile_id = who)
            and public.channel_visible_of(c.id, c.community_id, c.access_group_id, c.privacy, who))
    from public.channels c join public.access_groups a on a.id = c.access_group_id
    where c.id = target_channel
  ), false);
$$;

-- Report receivers: space group channels also reach that space's staff.
create or replace function public.channel_moderator_ids(target_channel uuid)
returns setof uuid language sql stable security definer set search_path = '' as $$
  select distinct x.profile_id from (
    select m.profile_id from public.channels c
    join public.products p on p.id = c.community_id
    join public.space_members m on m.space_id = p.space_id
    where c.id = target_channel
    union
    select m.profile_id from public.channels c
    join public.space_members m on m.role = 'owner'
    where c.id = target_channel and public.is_hub_space(public.product_space(c.community_id))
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
