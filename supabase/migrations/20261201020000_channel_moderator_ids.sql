-- Report notifications reached nobody: the app rebuilt each moderator's access with the
-- reporter's RLS client, which cannot read other people's profiles, grants or channel invites.
-- Fix: the moderation rule takes a profile (*_of(…, who)); the caller-bound functions wrap it
-- with auth.uid(), so one body serves both. channel_moderator_ids(channel) lists who moderates.
-- The *_of helpers reveal other people's access (grants), so browser roles cannot call them.

create function public.has_capability_of(target_space uuid, cap text, who uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.space_members m
    join public.role_capabilities rc on rc.role = m.role
    where m.space_id = target_space and m.profile_id = who and rc.capability = cap
  );
$$;

create or replace function public.has_capability(target_space uuid, cap text) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.has_capability_of(target_space, cap, auth.uid());
$$;

create function public.reaches_community_of(target_community uuid, who uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.products p
    join public.space_members m on m.space_id = p.space_id and m.profile_id = who
    where p.id = target_community and p.kind = 'community'
      and (m.role = any (array['owner', 'admin']) or exists (
        select 1 from public.space_member_communities t
        where t.community_id = p.id and t.profile_id = who))
  );
$$;

create or replace function public.reaches_community(target_community uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.reaches_community_of(target_community, auth.uid());
$$;

create function public.member_groups_of(target_community uuid, who uuid) returns setof uuid
language sql stable security definer set search_path = '' as $$
  select distinct coalesce(g.access_group_id, public.default_group(p.id))
  from public.grants g join public.products p on p.id = g.product_id
  where p.id = target_community and p.kind = 'community' and p.status = 'published'
    and g.profile_id = who and g.status = 'active'
    and (g.expires_at is null or g.expires_at > now());
$$;

create or replace function public.member_groups(target_community uuid) returns setof uuid
language sql stable security definer set search_path = '' as $$
  select public.member_groups_of(target_community, auth.uid());
$$;

create function public.channel_visible_of(c_id uuid, c_community uuid, c_group uuid, c_privacy text, who uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.reaches_community_of(c_community, who) or (
    c_group in (select public.member_groups_of(c_community, who))
    and (c_privacy = 'public' or exists (
      select 1 from public.channel_members cm where cm.channel_id = c_id and cm.profile_id = who))
  );
$$;

create or replace function public.channel_visible(c_id uuid, c_community uuid, c_group uuid, c_privacy text) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.channel_visible_of(c_id, c_community, c_group, c_privacy, auth.uid());
$$;

-- Staff with community.moderate who reach the community, or a picked moderator who reads the channel.
create function public.can_moderate_channel_of(target_channel uuid, who uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select (public.reaches_community_of(c.community_id, who)
            and public.has_capability_of(public.product_space(c.community_id), 'community.moderate', who))
        or (exists (select 1 from public.channel_moderators cm where cm.channel_id = c.id and cm.profile_id = who)
            and public.channel_visible_of(c.id, c.community_id, c.access_group_id, c.privacy, who))
    from public.channels c where c.id = target_channel
  ), false);
$$;

create or replace function public.can_moderate_channel(target_channel uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.can_moderate_channel_of(target_channel, auth.uid());
$$;

-- Report receivers. Readers of the channel only.
create function public.channel_moderator_ids(target_channel uuid) returns setof uuid
language sql stable security definer set search_path = '' as $$
  select distinct x.profile_id from (
    select m.profile_id from public.channels c
    join public.products p on p.id = c.community_id
    join public.space_members m on m.space_id = p.space_id
    where c.id = target_channel
    union
    select cm.profile_id from public.channel_moderators cm where cm.channel_id = target_channel
  ) x
  where public.can_read_channel(target_channel) and public.can_moderate_channel_of(target_channel, x.profile_id);
$$;

revoke execute on function public.has_capability_of(uuid, text, uuid) from public, anon, authenticated;
revoke execute on function public.reaches_community_of(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.member_groups_of(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.channel_visible_of(uuid, uuid, uuid, text, uuid) from public, anon, authenticated;
revoke execute on function public.can_moderate_channel_of(uuid, uuid) from public, anon, authenticated;
