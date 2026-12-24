-- Discover is open to every signed-in person (G29), but names there were readable by staff and
-- grant holders only, so plain members saw nobody's name, not even their own row.
drop policy space_profiles_read on public.space_profiles;
create policy space_profiles_read on public.space_profiles for select
  using (profile_id = auth.uid() or public.is_space_participant(space_id) or public.is_platform_admin()
    or (auth.uid() is not null and public.is_hub_space(space_id)));
