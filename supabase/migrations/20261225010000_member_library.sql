-- Member library (G39): owner turns it on per space (default off); editors pick each resource (default off).
-- Readers: people who belong to the space = staff, active grant, or joined a published club there.
alter table public.spaces add column library_on boolean not null default false;
alter table public.resources add column in_library boolean not null default false;

create function public.can_read_library(target_space uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.spaces s where s.id = target_space and s.library_on and s.status = 'live')
    and (public.in_space_of(target_space, (select auth.uid()))
      or exists (
        select 1 from public.club_members m join public.products p on p.id = m.club_id
        where p.space_id = target_space and p.kind = 'club' and p.status = 'published'
          and m.profile_id = (select auth.uid())));
$$;
revoke execute on function public.can_read_library(uuid) from public;
grant execute on function public.can_read_library(uuid) to anon, authenticated;

drop policy resources_read on public.resources;
create policy resources_read on public.resources for select
  using (public.has_capability(space_id, 'products.edit')
         or exists (select 1 from public.parts pt where pt.resource_id = resources.id)
         or (in_library and public.can_read_library(space_id)));
