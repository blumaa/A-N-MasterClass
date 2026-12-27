-- Studio People: add_person finds an account by email and gives it a space profile, only for
-- customers.manage; an existing space profile keeps its name; unknown email = null.
begin;
select plan(5);
select tests.one_organization();

do $$
declare
  s uuid := '39000000-0000-4000-8000-00000000000a';
begin
  perform tests.create_supabase_user('people-support', 'people-support@sqltest.dev');
  perform tests.create_supabase_user('people-assistant', 'people-assistant@sqltest.dev');
  perform tests.create_supabase_user('people-new', 'people-new@sqltest.dev');
  perform tests.create_supabase_user('people-known', 'people-known@sqltest.dev');
  insert into public.spaces (id, slug, name, status) values (s, 'sqltest-people', 'People', 'live');
  insert into public.space_members values
    (s, tests.get_supabase_uid('people-support'), 'support', now()),
    (s, tests.get_supabase_uid('people-assistant'), 'assistant', now());
  insert into public.person_profiles (profile_id, display_name) values (tests.get_supabase_uid('people-known'), 'Known Name');
  insert into public.space_profiles (space_id, profile_id) values (s, tests.get_supabase_uid('people-known'));
end $$;

select tests.authenticate_as('people-assistant');
select throws_ok($$ select public.add_person('39000000-0000-4000-8000-00000000000a', 'people-new@sqltest.dev', 'N') $$,
  '42501', null, 'no customers.manage: cannot add a person');

select tests.authenticate_as('people-support');
select is(public.add_person('39000000-0000-4000-8000-00000000000a', 'nobody@sqltest.dev', 'N'), null::uuid,
  'unknown email: null');
select is(public.add_person('39000000-0000-4000-8000-00000000000a', 'People-New@sqltest.dev', 'New Name'),
  tests.get_supabase_uid('people-new'), 'existing account: its id (email case ignored)');
select is(public.add_person('39000000-0000-4000-8000-00000000000a', 'people-known@sqltest.dev', 'Other'),
  tests.get_supabase_uid('people-known'), 'already has a space profile: its id');

reset role;
select results_eq(
  $$ select pp.display_name from public.space_profiles sp join public.person_profiles pp using (profile_id)
     where space_id = '39000000-0000-4000-8000-00000000000a' and profile_id in
       (select tests.get_supabase_uid('people-new') union all select tests.get_supabase_uid('people-known'))
     order by pp.display_name $$,
  $$ values ('Known Name'), ('New Name') $$,
  'new person named; known person keeps their name');

select * from finish(true);
rollback;
