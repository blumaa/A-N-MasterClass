-- Community membership (2026-12-14, user decision; differs from Kajabi, see docs/PLAN.md G29).
-- 1. Any active grant in a space joins that space's community (default group). Community grants
--    still add their access group on top.
-- 2. Hub space (slug 'discover' = HUB_SLUG in src/config/platform.ts): its community is open to
--    every signed-in person. The platform host serves the hub site.
-- 3. One community per space.
-- Mirrors src/features/community/api/access.ts and the fake communityRoster.

create function public.is_hub_space(target_space uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.spaces s where s.id = target_space and s.slug = 'discover');
$$;

-- Signed-in member of a published community by the rule above (not staff; see reaches_community_of).
create function public.in_community_of(target_community uuid, who uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select who is not null and exists (
    select 1 from public.products c
    where c.id = target_community and c.kind = 'community' and c.status = 'published'
      and (public.is_hub_space(c.space_id) or exists (
        select 1 from public.grants g join public.products p on p.id = g.product_id
        where p.space_id = c.space_id and g.profile_id = who and g.status = 'active'
          and (g.expires_at is null or g.expires_at > now())))
  );
$$;

create or replace function public.member_groups_of(target_community uuid, who uuid) returns setof uuid
language sql stable security definer set search_path = '' as $$
  select public.default_group(target_community) where public.in_community_of(target_community, who)
  union
  select g.access_group_id
  from public.grants g join public.products p on p.id = g.product_id
  where p.id = target_community and p.kind = 'community' and p.status = 'published'
    and g.access_group_id is not null and g.profile_id = who and g.status = 'active'
    and (g.expires_at is null or g.expires_at > now());
$$;

create or replace function public.can_read_community(target_community uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.reaches_community(target_community) or public.in_community_of(target_community, auth.uid());
$$;

create or replace function public.is_community_member(target_community uuid, target_profile uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.reaches_community_of(target_community, target_profile)
    or public.in_community_of(target_community, target_profile);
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
    select pr.id, null from c, public.profiles pr where public.is_hub_space(c.space_id)
  )
  select distinct on (r.profile_id) r.profile_id, r.role from r
  where public.can_read_community(target_community)
  order by r.profile_id, r.role nulls last;
$$;

create or replace function public.live_topics(tbl text, r jsonb) returns setof text
language plpgsql stable security definer set search_path = '' as $$
begin
  case tbl
  when 'messages' then
    if r->>'channel_id' is not null then
      return next 'channel:' || (r->>'channel_id');
    else
      return next 'dm:' || (r->>'thread_id');
      return query select 'inbox:' || p from public.dm_threads t, unnest(array[t.a_id, t.b_id]) p
        where t.id = (r->>'thread_id')::uuid;
    end if;
  when 'posts' then
    return next 'post:' || (r->>'id');
    return next 'channel:' || (r->>'channel_id');
  when 'post_photos' then
    return query select public.live_post_topics((r->>'post_id')::uuid);
  when 'comments' then
    if r->>'target_type' = 'post' then
      return query select public.live_post_topics((r->>'target_id')::uuid);
    end if;
  when 'reactions' then
    if r->>'target_type' = 'post' then
      return query select public.live_post_topics((r->>'target_id')::uuid);
    else
      return query select public.live_post_topics(c.target_id) from public.comments c
        where c.id = (r->>'target_id')::uuid and c.target_type = 'post';
    end if;
  -- Community structure and membership.
  when 'channels', 'access_groups', 'community_settings', 'post_approval_members', 'space_member_communities' then
    return next 'community:' || (r->>'community_id');
  when 'channel_members', 'channel_moderators' then
    return query select 'community:' || c.community_id from public.channels c where c.id = (r->>'channel_id')::uuid;
  -- Any grant in a space changes who is in its community.
  when 'grants' then
    return query select 'community:' || c.id from public.products p
      join public.products c on c.space_id = p.space_id and c.kind = 'community'
      where p.id = (r->>'product_id')::uuid;
  when 'space_members' then
    return query select 'community:' || p.id from public.products p
      where p.space_id = (r->>'space_id')::uuid and p.kind = 'community';
  when 'blocks' then
    return next 'inbox:' || (r->>'blocker_id');
    return next 'inbox:' || (r->>'blocked_id');
  end case;
end;
$$;


create unique index products_one_community on public.products (space_id) where kind = 'community';

revoke execute on function public.in_community_of(uuid, uuid) from public, anon, authenticated;

-- The hub space and its open community.
insert into public.spaces (slug, name, status) values ('discover', 'Discover Kinbaku', 'live');
insert into public.products (space_id, kind, slug, title, status)
  select s.id, 'community', 'discover-kinbaku', 'Discover Kinbaku', 'published' from public.spaces s where s.slug = 'discover';
insert into public.channels (community_id, access_group_id, title, kind, privacy, read_only, position)
  select p.id, public.default_group(p.id), 'General', 'feed', 'public', false, 0
  from public.products p join public.spaces s on s.id = p.space_id
  where s.slug = 'discover' and p.kind = 'community';
