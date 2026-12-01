-- Members saw an empty community: directory(), DM targets, mentions and notification receivers
-- read grants + space_members with the viewer's RLS, and members only read their own rows.
-- community_roster returns who is in a community (ids + space role) to its readers; grants stay private.
-- Same membership rule as is_community_member.
create function public.community_roster(target_community uuid)
returns table (profile_id uuid, role text)
language sql stable security definer set search_path = '' as $$
  with r as (
    select m.profile_id, m.role
    from public.products p
    join public.space_members m on m.space_id = p.space_id
    where p.id = target_community
      and (m.role = any (array['owner', 'admin']) or exists (
        select 1 from public.space_member_communities t
        where t.community_id = p.id and t.profile_id = m.profile_id))
    union all
    select g.profile_id, null
    from public.grants g
    where g.product_id = target_community and g.status = 'active'
      and (g.expires_at is null or g.expires_at > now())
  )
  select distinct on (r.profile_id) r.profile_id, r.role from r
  where public.can_read_community(target_community)
  order by r.profile_id, r.role nulls last;
$$;

-- Participants see the staff of their space (owner DMs, step-comment moderators).
drop policy space_members_read on public.space_members;
create policy space_members_read on public.space_members for select
  using (profile_id = auth.uid() or public.is_space_participant(space_id) or public.is_platform_admin());
