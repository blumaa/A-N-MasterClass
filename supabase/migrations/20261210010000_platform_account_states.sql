-- Platform admin area (G1): has a person signed in yet, and when does their newest unused sign-in
-- link run out. last_sign_in_at lives in auth.users, so a definer function reads it, super admins only.
-- target_space null = platform links; else that space's links. link_expires_at may be in the past.
create function public.platform_account_states(ids uuid[], target_space uuid)
returns table (profile_id uuid, last_sign_in_at timestamptz, link_expires_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_platform_admin() then
    raise exception 'platform admin required' using errcode = '42501';
  end if;
  return query
    select p.id, u.last_sign_in_at,
      (select max(t.expires_at) from public.claim_tokens t
        where t.profile_id = p.id and t.space_id is not distinct from target_space and t.used_at is null)
    from public.profiles p join auth.users u on u.id = p.id
    where p.id = any(ids);
end;
$$;

revoke execute on function public.platform_account_states(uuid[], uuid) from public, anon;
grant execute on function public.platform_account_states(uuid[], uuid) to authenticated;
