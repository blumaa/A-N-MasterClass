-- One profile per person per organization (G45): one name in all its spaces; a space row only says who belongs there.
begin;
select plan(20);
select tests.one_organization();

do $$
declare
  a uuid := '54000000-0000-4000-8000-00000000000a';
  b uuid := '54000000-0000-4000-8000-00000000000b';
  who text;
begin
  foreach who in array array['pp-owner', 'pp-both', 'pp-a', 'pp-b', 'pp-new'] loop
    perform tests.create_supabase_user(who, who || '@sqltest.dev');
  end loop;
  insert into public.spaces (id, slug, name, status) values (a, 'pp-a', 'A', 'live'), (b, 'pp-b', 'B', 'live');
  insert into public.space_members values
    (a, tests.get_supabase_uid('pp-owner'), 'owner', now()), (a, tests.get_supabase_uid('pp-a'), 'support', now()),
    (b, tests.get_supabase_uid('pp-b'), 'support', now());
  insert into public.person_profiles (profile_id, display_name) values
    (tests.get_supabase_uid('pp-both'), 'Both'), (tests.get_supabase_uid('pp-a'), 'Only A'), (tests.get_supabase_uid('pp-b'), 'Only B');
  insert into public.space_profiles (space_id, profile_id) values
    (a, tests.get_supabase_uid('pp-both')), (b, tests.get_supabase_uid('pp-both')),
    (a, tests.get_supabase_uid('pp-a')), (b, tests.get_supabase_uid('pp-b'));
end $$;

create temp table ids as select tests.get_supabase_uid('pp-both') as both_id, tests.get_supabase_uid('pp-new') as new_id;
grant select on ids to authenticated, anon;

select throws_ok($$ insert into public.space_profiles (space_id, profile_id)
  select '54000000-0000-4000-8000-00000000000a', new_id from ids $$, '23503', null, 'nobody is in a space without a name');

-- Read: follows the space rows the caller can read.
select tests.authenticate_as('pp-a');
select set_eq($$ select display_name from public.person_profiles where display_name in ('Both', 'Only A', 'Only B') $$,
  array['Both', 'Only A', 'Only B'], 'names of the organization');
select tests.authenticate_as('pp-b');
select set_eq($$ select display_name from public.person_profiles where display_name in ('Both', 'Only A', 'Only B') $$,
  array['Both', 'Only A', 'Only B'], 'same from the other space');
select tests.authenticate_as('pp-new');
select is_empty($$ select 1 from public.person_profiles where display_name in ('Both', 'Only A', 'Only B') $$, 'outsider reads no names');

-- Write: own row only.
select throws_ok($$ insert into public.person_profiles (profile_id, display_name) select both_id, 'Fake' from ids $$,
  '42501', null, 'no profile for someone else');
select lives_ok($$ insert into public.person_profiles (profile_id, display_name) select new_id, 'New' from ids $$, 'own profile created');
select is((select display_name from public.person_profiles, ids where profile_id = new_id), 'New', 'own profile readable without a space');
select ok(exists (select 1 from public.space_profiles sp join public.spaces s on s.id = sp.space_id, ids
  where s.slug = 'discover' and sp.profile_id = new_id), 'a profile puts them in Discover');
select throws_ok($$ insert into public.space_profiles (space_id, profile_id)
  select '54000000-0000-4000-8000-00000000000a', new_id from ids $$, '42501', null, 'nobody adds themselves to a closed space');
update public.person_profiles set display_name = 'Hacked' from ids where profile_id = both_id;
select tests.authenticate_as('pp-both');
select is((select display_name from public.person_profiles, ids where profile_id = both_id), 'Both', 'others cannot rename a person');
update public.person_profiles set display_name = 'Renamed' from ids where profile_id = both_id;
select tests.authenticate_as('pp-a');
select is((select display_name from public.person_profiles, ids where profile_id = both_id), 'Renamed', 'rename seen in space A');
select tests.authenticate_as('pp-b');
select is((select display_name from public.person_profiles, ids where profile_id = both_id), 'Renamed', 'rename seen in space B');
select tests.clear_authentication();
select is((select count(*)::int from public.person_profiles), 0, 'guests read nothing');
reset role;

-- Staff add by email: a known person keeps their name.
select ok(not has_function_privilege('authenticated', 'public.add_space_profile(uuid, uuid, text)', 'execute'), 'helper is internal');
select tests.authenticate_as('pp-owner');
select is(public.add_person('54000000-0000-4000-8000-00000000000a', 'pp-new@sqltest.dev', 'Staff typed'), (select new_id from ids), 'known person added');
select is((select display_name from public.person_profiles, ids where profile_id = new_id), 'New', 'keeps their own name');
reset role;

-- Member data of one space carries the shared profile; leaving a space keeps it.
select is(public.member_space_data('54000000-0000-4000-8000-00000000000b', (select both_id from ids))->'profile'->>'display_name', 'Renamed', 'export has the name');
select is(public.member_space_data('54000000-0000-4000-8000-00000000000b', (select new_id from ids))->'profile', 'null'::jsonb, 'no profile for a space they are not in');
select is(public.erase_member_space('54000000-0000-4000-8000-00000000000b', (select both_id from ids)), '{"last_space": false}'::jsonb, 'left space B');
select is((select display_name from public.person_profiles, ids where profile_id = both_id), 'Renamed', 'name stays while in space A');

select * from finish(true);
rollback;
