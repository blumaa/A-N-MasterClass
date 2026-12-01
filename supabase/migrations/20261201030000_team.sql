-- Studio Team page (G15). Staff managers cannot read other profiles (emails) or write another
-- person's space profile, so space_staff + add_staff do that, gated on staff.manage.
-- Fix: an admin could demote the owner (update policy checked only the new row). Now the old row too.
-- Removing staff drops their community ticks in that space (no FK ties ticks to space_members).

drop policy space_members_update on public.space_members;
create policy space_members_update on public.space_members for update
  using (
    public.is_platform_admin()
    or (public.has_capability(space_id, 'staff.manage')
        and (role <> 'owner' or public.space_role(space_id) = 'owner'))
  )
  with check (
    public.is_platform_admin()
    or (public.has_capability(space_id, 'staff.manage')
        and (role <> 'owner' or public.space_role(space_id) = 'owner'))
  );

-- Staff with name + email. Empty unless the caller has staff.manage.
create function public.space_staff(target_space uuid)
returns table (profile_id uuid, role text, display_name text, email text)
language sql stable security definer set search_path = '' as $$
  select m.profile_id, m.role, coalesce(sp.display_name, pr.email::text), pr.email::text
  from public.space_members m
  join public.profiles pr on pr.id = m.profile_id
  left join public.space_profiles sp on sp.space_id = m.space_id and sp.profile_id = m.profile_id
  where m.space_id = target_space and public.has_capability(target_space, 'staff.manage');
$$;

-- Adds the account with this email as staff (never owner) and gives it a space profile.
-- Null when no account has the email (the app then creates one with the auth admin API).
create function public.add_staff(target_space uuid, staff_email text, staff_role text, staff_name text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  who uuid;
begin
  if not public.has_capability(target_space, 'staff.manage') then
    raise exception 'staff.manage required' using errcode = '42501';
  end if;
  if staff_role not in ('admin', 'assistant', 'support') then
    raise exception 'staff role must be admin, assistant or support' using errcode = '23514';
  end if;
  select p.id into who from public.profiles p where p.email = lower(staff_email);
  if who is null then
    return null;
  end if;
  insert into public.space_members (space_id, profile_id, role) values (target_space, who, staff_role);
  insert into public.space_profiles (space_id, profile_id, display_name) values (target_space, who, staff_name)
    on conflict (space_id, profile_id) do nothing;
  return who;
end;
$$;

create function public.drop_staff_ticks() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.space_member_communities t
  using public.products p
  where p.id = t.community_id and p.space_id = old.space_id and t.profile_id = old.profile_id;
  return old;
end;
$$;

create trigger space_members_drop_ticks after delete on public.space_members
  for each row execute function public.drop_staff_ticks();

revoke execute on function public.space_staff(uuid) from public, anon;
revoke execute on function public.add_staff(uuid, text, text, text) from public, anon;
revoke execute on function public.drop_staff_ticks() from public, anon, authenticated;
grant execute on function public.space_staff(uuid) to authenticated;
grant execute on function public.add_staff(uuid, text, text, text) to authenticated;
