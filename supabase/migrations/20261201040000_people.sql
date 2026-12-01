-- Studio People: staff with customers.manage add a person by email and grant them an offer
-- (Kajabi "Grant offer"). Staff cannot read other accounts' emails or insert other people's
-- space profiles, so add_person does that, gated on customers.manage. Grants go in under the
-- existing grants_insert policy (source manual).

-- Profile id of the account with the email, now with a space profile here; null when no account.
create function public.add_person(target_space uuid, person_email text, person_name text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  who uuid;
begin
  if not public.has_capability(target_space, 'customers.manage') then
    raise exception 'customers.manage required' using errcode = '42501';
  end if;
  select p.id into who from public.profiles p where p.email = lower(person_email);
  if who is null then
    return null;
  end if;
  insert into public.space_profiles (space_id, profile_id, display_name) values (target_space, who, person_name)
  on conflict do nothing;
  return who;
end;
$$;

revoke all on function public.add_person(uuid, text, text) from public, anon;
grant execute on function public.add_person(uuid, text, text) to authenticated;
