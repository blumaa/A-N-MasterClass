-- Platform admins: set_platform_admin turns the flag on/off by email, platform admins only;
-- unknown email = null; nobody removes themselves (so one admin always stays).
begin;
select plan(7);

do $$
begin
  perform tests.create_supabase_user('pa-admin', 'pa-admin@sqltest.dev');
  perform tests.create_supabase_user('pa-other', 'pa-other@sqltest.dev');
  update public.profiles set is_platform_admin = true where id = tests.get_supabase_uid('pa-admin');
end $$;

create temp table ids (name text, id uuid) on commit drop;
insert into ids select n, tests.get_supabase_uid(n) from unnest(array['pa-admin', 'pa-other']) n;
grant select on ids to authenticated;

select tests.authenticate_as('pa-other');
select throws_ok($$ select public.set_platform_admin('pa-other@sqltest.dev', true) $$,
  '42501', null, 'not an admin: cannot grant');

select tests.authenticate_as('pa-admin');
select is(public.set_platform_admin('nobody@sqltest.dev', true), null::uuid, 'unknown email: null');
select is(public.set_platform_admin('PA-OTHER@sqltest.dev', true), (select id from ids where name = 'pa-other'),
  'grant by email, case-insensitive');
select ok((select is_platform_admin from public.profiles where id = (select id from ids where name = 'pa-other')),
  'flag is on');
select throws_ok($$ select public.set_platform_admin('pa-admin@sqltest.dev', false) $$,
  '23514', 'you cannot remove yourself', 'cannot remove yourself');

select tests.authenticate_as('pa-other');
select is(public.set_platform_admin('pa-admin@sqltest.dev', false), (select id from ids where name = 'pa-admin'),
  'new admin can remove another');

reset role;
select ok(not (select is_platform_admin from public.profiles where id = tests.get_supabase_uid('pa-admin')),
  'flag is off');

select * from finish(true);
rollback;
