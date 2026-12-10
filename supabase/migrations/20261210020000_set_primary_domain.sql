-- Make a domain its space's primary (G17). Two updates in one call: clear, then set, so the
-- one-primary unique index never sees two primaries. Invoker rights: space_domains_write RLS
-- (super admins) applies, so anyone else updates no rows and gets false. Unknown host = false.
create function public.set_primary_domain(target_host text)
returns boolean
language plpgsql set search_path = '' as $$
declare
  target_space uuid;
begin
  select d.space_id into target_space from public.space_domains d where d.host = lower(target_host);
  if target_space is null then
    return false;
  end if;
  update public.space_domains set is_primary = false where space_id = target_space and is_primary;
  update public.space_domains set is_primary = true where host = lower(target_host);
  return found;
end;
$$;

revoke execute on function public.set_primary_domain(text) from public, anon;
grant execute on function public.set_primary_domain(text) to authenticated, service_role;
