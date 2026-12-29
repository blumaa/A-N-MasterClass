-- G31 step 3: space staff (products.edit) make their space group in the hub and manage its channels.
-- Only their own group: not the hub's groups, not another space's group. Channel order is per group.
begin;
select plan(11);
select tests.one_organization();

create temp table ids as select
  (select p.id from public.products p join public.spaces s on s.id = p.space_id
    where s.slug = 'discover' and p.kind = 'community') as hub;
grant select on ids to authenticated;

do $$
begin
  perform tests.create_supabase_user('sc-staff', 'sc-staff@sqltest.dev');
  perform tests.create_supabase_user('sc-other', 'sc-other@sqltest.dev');
  insert into public.spaces (id, slug, name) values
    ('50050050-5005-4005-8005-500500500500', 'sc-space', 'SC'),
    ('50050050-5005-4005-8005-500500500509', 'sc-other', 'SC Other');
  insert into public.space_members (space_id, profile_id, role) values
    ('50050050-5005-4005-8005-500500500500', tests.get_supabase_uid('sc-staff'), 'assistant'),
    ('50050050-5005-4005-8005-500500500509', tests.get_supabase_uid('sc-other'), 'owner');
end $$;

select tests.authenticate_as('sc-other');
select throws_ok($$ insert into public.access_groups (community_id, title, space_id)
  values ((select hub from ids), 'SC', '50050050-5005-4005-8005-500500500500') $$,
  '42501', null, 'other space owner cannot make my group');

select tests.authenticate_as('sc-staff');
select lives_ok($$ insert into public.access_groups (id, community_id, title, space_id)
  values ('50050050-5005-4005-8005-500500500501', (select hub from ids), 'SC', '50050050-5005-4005-8005-500500500500') $$,
  'staff make their space group');
select lives_ok($$ insert into public.channels (id, community_id, access_group_id, title, position) values
  ('50050050-5005-4005-8005-500500500502', (select hub from ids), '50050050-5005-4005-8005-500500500501', 'One', 0),
  ('50050050-5005-4005-8005-500500500503', (select hub from ids), '50050050-5005-4005-8005-500500500501', 'Two', 1) $$,
  'staff add channels to their group');
select throws_ok($$ insert into public.channels (community_id, access_group_id, title)
  values ((select hub from ids), public.default_group((select hub from ids)), 'Sneaky') $$,
  '42501', null, 'not in the hub default group');
select throws_ok($$ update public.channels set access_group_id = public.default_group((select hub from ids))
  where id = '50050050-5005-4005-8005-500500500502' $$,
  '42501', null, 'cannot move a channel out of the group');
select lives_ok($$ update public.channels set title = 'Uno' where id = '50050050-5005-4005-8005-500500500502' $$,
  'staff rename');
select lives_ok($$ select public.move_row('channels', '50050050-5005-4005-8005-500500500503', 'up') $$, 'staff reorder');

reset role;
select is((select title from public.channels where id = '50050050-5005-4005-8005-500500500502'), 'Uno', 'renamed');
select ok((select a.position > b.position from public.channels a, public.channels b
  where a.id = '50050050-5005-4005-8005-500500500502' and b.id = '50050050-5005-4005-8005-500500500503'),
  'order swaps inside the group');

select tests.authenticate_as('sc-other');
select throws_ok($$ insert into public.channels (community_id, access_group_id, title)
  values ((select hub from ids), '50050050-5005-4005-8005-500500500501', 'Theirs') $$,
  '42501', null, 'other space owner cannot add to my group');

select tests.authenticate_as('sc-staff');
delete from public.channels where id = '50050050-5005-4005-8005-500500500503';
reset role;
select ok(not exists (select 1 from public.channels where id = '50050050-5005-4005-8005-500500500503'), 'staff delete');

select * from finish(true);
rollback;
