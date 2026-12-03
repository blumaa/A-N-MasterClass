-- Platform admins manage platform admins (G1). Clients cannot update is_platform_admin
-- (column grant), so this definer function does it, gated on is_platform_admin().
-- Null = no account with the email. Nobody removes themselves: one admin always stays.
create function public.set_platform_admin(admin_email text, make_admin boolean)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  who uuid;
begin
  if not public.is_platform_admin() then
    raise exception 'platform admin required' using errcode = '42501';
  end if;
  select p.id into who from public.profiles p where p.email = lower(admin_email);
  if who is null then
    return null;
  end if;
  if who = auth.uid() and not make_admin then
    raise exception 'you cannot remove yourself' using errcode = '23514';
  end if;
  update public.profiles set is_platform_admin = make_admin where id = who;
  return who;
end;
$$;

revoke execute on function public.set_platform_admin(text, boolean) from public, anon;
grant execute on function public.set_platform_admin(text, boolean) to authenticated;
