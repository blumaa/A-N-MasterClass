-- Super admins act as owner in every space (G1: they see and run everything). SSOT: the three
-- role helpers. space_role (and is_space_staff on it), has_capability_of (and has_capability)
-- and reaches_community_of treat a platform admin as 'owner'. The admin is not added to
-- space_members, so team lists, owner lists and moderator lists stay as they are.

create function public.is_platform_admin_of(who uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select p.is_platform_admin from public.profiles p where p.id = who), false);
$$;

create or replace function public.space_role(target_space uuid) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select m.role from public.space_members m where m.space_id = target_space and m.profile_id = auth.uid()),
    case when public.is_platform_admin() then 'owner' end);
$$;

create or replace function public.has_capability_of(target_space uuid, cap text, who uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.space_members m
    join public.role_capabilities rc on rc.role = m.role
    where m.space_id = target_space and m.profile_id = who and rc.capability = cap
  ) or (public.is_platform_admin_of(who) and exists (
    select 1 from public.role_capabilities rc where rc.role = 'owner' and rc.capability = cap));
$$;

create or replace function public.reaches_community_of(target_community uuid, who uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.products p
    join public.space_members m on m.space_id = p.space_id and m.profile_id = who
    where p.id = target_community and p.kind = 'community'
      and (m.role = any (array['owner', 'admin']) or exists (
        select 1 from public.space_member_communities t
        where t.community_id = p.id and t.profile_id = who))
  ) or (public.is_platform_admin_of(who) and exists (
    select 1 from public.products p where p.id = target_community and p.kind = 'community'));
$$;

revoke execute on function public.is_platform_admin_of(uuid) from public, anon, authenticated;
