-- Platform people: set_platform_role sets super admin / creator / none by email, super admins only;
-- unknown email = null; nobody changes their own role. create_own_space: creators and super
-- admins make a draft space they own.
begin;
select plan(13);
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
select throws_ok($$ select public.create_own_space((select id from public.spaces where slug = 'discover'), 'pa-nope', 'Nope', 'Other') $$,
  '42501', null, 'not a creator: cannot create a space');

select tests.authenticate_as('pa-admin');
select is(public.set_platform_role('nobody@sqltest.dev', 'admin'), null::uuid, 'unknown email: null');
select throws_ok($$ select public.set_platform_role('pa-other@sqltest.dev', 'boss') $$,
  '22023', 'unknown platform role', 'unknown role refused');
select is(public.set_platform_role('PA-OTHER@sqltest.dev', 'creator'), (select id from ids where name = 'pa-other'),
  'creator by email, case-insensitive');
select throws_ok($$ select public.set_platform_role('pa-admin@sqltest.dev', null) $$,
  '23514', 'you cannot change your own role', 'cannot change own role');

select tests.authenticate_as('pa-other');
select ok(public.is_creator() and not public.is_platform_admin(), 'creator only');
select lives_ok($$ select public.create_own_space((select id from public.spaces where slug = 'discover'), 'pa-mine', 'Mine', 'Other') $$, 'creator creates a space');
select is((select role from public.space_members m join public.spaces s on s.id = m.space_id
            where s.slug = 'pa-mine' and m.profile_id = auth.uid()), 'owner', 'creator owns it');
select is((select status from public.spaces where slug = 'pa-mine'), 'draft', 'starts as draft');
select is((select pp.display_name from public.space_profiles p join public.person_profiles pp using (organization_id, profile_id) join public.spaces s on s.id = p.space_id
            where s.slug = 'pa-mine'), 'Other', 'owner name set');

select tests.authenticate_as('pa-admin');
select is(public.set_platform_role('pa-other@sqltest.dev', 'admin'), (select id from ids where name = 'pa-other'),
  'creator to super admin');
reset role;
select ok((select is_platform_admin and not is_creator from public.profiles where id = (select id from ids where name = 'pa-other')),
  'one role at a time');

select * from finish(true);
rollback;
