-- Platform people (G1). Two roles: super admin (is_platform_admin, all spaces) and creator
-- (is_creator, makes and runs own spaces). One role per person; set only by a super admin.
-- Platform claim link: claim_tokens.space_id null = one-time sign-in on the platform host.

alter table public.profiles add column is_creator boolean not null default false;

create function public.is_creator() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select p.is_creator from public.profiles p where p.id = auth.uid()), false);
$$;

-- Replaces set_platform_admin (20261203000000). new_role: 'admin', 'creator' or null (none).
-- Null result = no account with the email. Nobody changes their own role: one admin always stays.
drop function public.set_platform_admin(text, boolean);

create function public.set_platform_role(person_email text, new_role text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  who uuid;
begin
  if not public.is_platform_admin() then
    raise exception 'platform admin required' using errcode = '42501';
  end if;
  if new_role is not null and new_role not in ('admin', 'creator') then
    raise exception 'unknown platform role' using errcode = '22023';
  end if;
  select p.id into who from public.profiles p where p.email = lower(person_email);
  if who is null then
    return null;
  end if;
  if who = auth.uid() then
    raise exception 'you cannot change your own role' using errcode = '23514';
  end if;
  update public.profiles
  set is_platform_admin = coalesce(new_role = 'admin', false), is_creator = coalesce(new_role = 'creator', false)
  where id = who;
  return who;
end;
$$;

-- A creator (or super admin) makes a draft space owned by themselves.
create function public.create_own_space(space_slug text, space_name text, owner_name text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  sid uuid;
begin
  if not (public.is_creator() or public.is_platform_admin()) then
    raise exception 'creator required' using errcode = '42501';
  end if;
  insert into public.spaces (slug, name) values (space_slug, space_name) returning id into sid;
  insert into public.space_members (space_id, profile_id, role) values (sid, auth.uid(), 'owner');
  insert into public.space_profiles (space_id, profile_id, display_name) values (sid, auth.uid(), owner_name);
  return sid;
end;
$$;

alter table public.claim_tokens alter column space_id drop not null;

-- Marks a valid (unused, unexpired, platform) claim link used and returns it; else no row.
-- consume_claim_token never matches these (space_id = target_space is never true for null).
create function public.consume_platform_claim_token(hash text) returns setof public.claim_tokens
language sql security definer set search_path = '' as $$
  update public.claim_tokens
  set used_at = now()
  where token_hash = hash and space_id is null and used_at is null and expires_at > now()
  returning *;
$$;

revoke execute on function public.set_platform_role(text, text) from public, anon;
grant execute on function public.set_platform_role(text, text) to authenticated;
revoke execute on function public.create_own_space(text, text, text) from public, anon;
grant execute on function public.create_own_space(text, text, text) to authenticated;
revoke execute on function public.consume_platform_claim_token(text) from public, anon, authenticated;
grant execute on function public.consume_platform_claim_token(text) to service_role;
