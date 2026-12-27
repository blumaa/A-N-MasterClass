-- Studio Team: space_staff lists staff with email to staff.manage only; add_staff adds an existing
-- account ; an admin manages other admins, never themselves; removing staff drops their ticks.
begin;
select plan(12);
select tests.one_organization();

do $$
declare
  s uuid := '38000000-0000-4000-8000-00000000000a';
  comm uuid := '38000000-0000-4000-8000-000000000c01';
begin
  perform tests.create_supabase_user('team-owner', 'team-owner@sqltest.dev');
  perform tests.create_supabase_user('team-admin', 'team-admin@sqltest.dev');
  perform tests.create_supabase_user('team-assistant', 'team-assistant@sqltest.dev');
  perform tests.create_supabase_user('team-new', 'team-new@sqltest.dev');
  insert into public.spaces (id, slug, name, status) values (s, 'sqltest-team', 'Team', 'live');
  insert into public.space_members values
    (s, tests.get_supabase_uid('team-owner'), 'owner', now()),
    (s, tests.get_supabase_uid('team-admin'), 'owner', now()),
    (s, tests.get_supabase_uid('team-assistant'), 'assistant', now());
  insert into public.person_profiles (profile_id, display_name) values (tests.get_supabase_uid('team-owner'), 'Owner Name');
  insert into public.space_profiles (space_id, profile_id) values (s, tests.get_supabase_uid('team-owner'));
  insert into public.products (id, space_id, kind, slug, title, status) values
    (comm, s, 'community', 'community', 'C', 'published');
  insert into public.space_member_communities values (comm, tests.get_supabase_uid('team-assistant'));
end $$;

create temp table ids (name text, id uuid) on commit drop;
insert into ids select n, tests.get_supabase_uid(n) from unnest(array['team-owner', 'team-admin', 'team-assistant', 'team-new']) n;
grant select on ids to authenticated;

select tests.authenticate_as('team-assistant');
select is_empty($$ select * from public.space_staff('38000000-0000-4000-8000-00000000000a') $$,
  'no staff.manage: empty staff list');
select throws_ok($$ select public.add_staff('38000000-0000-4000-8000-00000000000a', 'team-new@sqltest.dev', 'support', 'N') $$,
  '42501', null, 'no staff.manage: cannot add staff');

select tests.authenticate_as('team-admin');
select results_eq(
  $$ select display_name, email from public.space_staff('38000000-0000-4000-8000-00000000000a') where email = 'team-owner@sqltest.dev' $$,
  $$ values ('Owner Name', 'team-owner@sqltest.dev') $$,
  'staff list carries name and email');
select is((select count(*)::int from public.space_staff('38000000-0000-4000-8000-00000000000a')), 3, 'every staff row');
select is(public.add_staff('38000000-0000-4000-8000-00000000000a', 'nobody@sqltest.dev', 'support', 'N'), null::uuid,
  'unknown email: null');
select throws_ok($$ select public.add_staff('38000000-0000-4000-8000-00000000000a', 'team-new@sqltest.dev', 'boss', 'N') $$,
  '23514', null, 'unknown role refused');
select is(public.add_staff('38000000-0000-4000-8000-00000000000a', 'TEAM-NEW@sqltest.dev', 'support', 'New Person'),
  (select id from ids where name = 'team-new'), 'existing account added, email case-insensitive');
select throws_ok($$ select public.add_staff('38000000-0000-4000-8000-00000000000a', 'team-new@sqltest.dev', 'support', 'N') $$,
  '23505', null, 'already staff');

update public.space_members set role = 'support'
  where space_id = '38000000-0000-4000-8000-00000000000a' and profile_id = (select id from ids where name = 'team-admin');
update public.space_members set role = 'support'
  where space_id = '38000000-0000-4000-8000-00000000000a' and profile_id = (select id from ids where name = 'team-owner');
delete from public.space_members
  where space_id = '38000000-0000-4000-8000-00000000000a' and profile_id = (select id from ids where name = 'team-assistant');

reset role;
select is((select role from public.space_members where space_id = '38000000-0000-4000-8000-00000000000a'
  and profile_id = tests.get_supabase_uid('team-owner')), 'support', 'an admin changes another admin');
select is((select role from public.space_members where space_id = '38000000-0000-4000-8000-00000000000a'
  and profile_id = tests.get_supabase_uid('team-admin')), 'owner', 'never themselves: one admin stays');
select is((select pp.display_name from public.space_profiles sp join public.person_profiles pp using (profile_id)
  where sp.space_id = '38000000-0000-4000-8000-00000000000a' and profile_id = tests.get_supabase_uid('team-new')), 'New Person', 'new staff gets a space profile');
select is_empty($$ select 1 from public.space_member_communities where profile_id = tests.get_supabase_uid('team-assistant') $$,
  'removed staff lose their community ticks');

select * from finish(true);
rollback;
