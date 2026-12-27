-- Platform people: set_platform_role sets super admin or none by email, super admins only;
-- unknown email = null; nobody changes their own role.
begin;
select plan(7);
select tests.one_organization();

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
select throws_ok($$ select public.set_platform_role('pa-other@sqltest.dev', 'admin') $$,
  '42501', null, 'not an admin: cannot set roles');

select tests.authenticate_as('pa-admin');
select is(public.set_platform_role('nobody@sqltest.dev', 'admin'), null::uuid, 'unknown email: null');
select throws_ok($$ select public.set_platform_role('pa-other@sqltest.dev', 'creator') $$,
  '22023', 'unknown platform role', 'unknown role refused');
select throws_ok($$ select public.set_platform_role('pa-admin@sqltest.dev', null) $$,
  '23514', 'you cannot change your own role', 'cannot change own role');
select is(public.set_platform_role('PA-OTHER@sqltest.dev', 'admin'), (select id from ids where name = 'pa-other'), 'by email, case-insensitive');
reset role;
select ok((select is_platform_admin from public.profiles where id = (select id from ids where name = 'pa-other')), 'now super admin');
select tests.authenticate_as('pa-admin');
select public.set_platform_role('pa-other@sqltest.dev', null);
reset role;
select ok((select not is_platform_admin from public.profiles where id = (select id from ids where name = 'pa-other')), 'and off again');

select * from finish(true);
rollback;
