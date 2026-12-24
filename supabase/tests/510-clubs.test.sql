-- G32 step 1: clubs. Product kind 'club' owned by a space; free join; own group + channel in the hub.
begin;
select plan(29);

create temp table ids as select
  (select p.id from public.products p join public.spaces s on s.id = p.space_id
    where s.slug = 'discover' and p.kind = 'community') as hub;
grant select on ids to authenticated, anon;

do $$
begin
  perform tests.create_supabase_user('cl-staff', 'cl-staff@sqltest.dev');
  perform tests.create_supabase_user('cl-other', 'cl-other@sqltest.dev');
  perform tests.create_supabase_user('cl-reader', 'cl-reader@sqltest.dev');
  perform tests.create_supabase_user('cl-buyer', 'cl-buyer@sqltest.dev');
  insert into public.spaces (id, slug, name) values
    ('51051051-5105-4105-8105-510510510510', 'cl-space', 'CL'),
    ('51051051-5105-4105-8105-510510510519', 'cl-other', 'CL Other');
  insert into public.space_members (space_id, profile_id, role) values
    ('51051051-5105-4105-8105-510510510510', tests.get_supabase_uid('cl-staff'), 'admin'),
    ('51051051-5105-4105-8105-510510510519', tests.get_supabase_uid('cl-other'), 'owner');
  -- The space's own hub group (G31 step 3): a club group must fit next to it.
  insert into public.access_groups (id, community_id, title, space_id)
    values ('51051051-5105-4105-8105-510510510511', (select hub from ids), 'CL', '51051051-5105-4105-8105-510510510510');
  insert into public.products (id, space_id, kind, slug, title, status)
    values ('51051051-5105-4105-8105-510510510512', '51051051-5105-4105-8105-510510510510', 'program', 'cl-p', 'P', 'published');
  insert into public.grants (product_id, profile_id, source)
    values ('51051051-5105-4105-8105-510510510512', tests.get_supabase_uid('cl-buyer'), 'manual');
end $$;

-- Create
select tests.authenticate_as('cl-staff');
select lives_ok($$ insert into public.products (id, space_id, kind, slug, title) values
  ('51051051-5105-4105-8105-510510510521', '51051051-5105-4105-8105-510510510510', 'club', 'cl-book', 'Book club'),
  ('51051051-5105-4105-8105-510510510522', '51051051-5105-4105-8105-510510510510', 'club', 'cl-film', 'Film club') $$,
  'staff make many clubs in one space');
reset role;
select is((select count(*)::int from public.access_groups where club_id in
  ('51051051-5105-4105-8105-510510510521', '51051051-5105-4105-8105-510510510522')
  and space_id = '51051051-5105-4105-8105-510510510510' and community_id = (select hub from ids)), 2, 'each club has a hub group');
create temp table book as select a.id as grp, c.id as chan from public.access_groups a
  join public.channels c on c.access_group_id = a.id where a.club_id = '51051051-5105-4105-8105-510510510521';
grant select on book to authenticated, anon;
select is((select count(*)::int from book), 1, 'the group has one channel');
select is((select title from public.channels where id = (select chan from book)), 'Book club', 'channel has the club title');

-- Draft
select tests.authenticate_as('cl-reader');
select throws_ok($$ insert into public.club_members (club_id, profile_id)
  values ('51051051-5105-4105-8105-510510510521', auth.uid()) $$, '23514', 'not a published club', 'draft club: nobody joins');

-- Publish and rename
select tests.authenticate_as('cl-staff');
select ok(public.can_read_channel((select chan from book)), 'staff read the channel of a draft club');
update public.products set status = 'published', title = 'Reading club' where id = '51051051-5105-4105-8105-510510510521';
reset role;
select is((select title from public.access_groups where id = (select grp from book)), 'Reading club', 'rename reaches the group');
select is((select title from public.channels where id = (select chan from book)), 'Reading club', 'rename reaches the channel');

-- Join
select tests.authenticate_as('cl-reader');
select ok(not public.can_read_channel((select chan from book)), 'not joined: channel closed');
select throws_ok($$ insert into public.club_members (club_id, profile_id)
  values ('51051051-5105-4105-8105-510510510521', tests.get_supabase_uid('cl-buyer')) $$, '42501', null, 'cannot join for someone else');
select throws_ok($$ insert into public.club_members (club_id, profile_id)
  values ('51051051-5105-4105-8105-510510510512', auth.uid()) $$, '23514', 'not a published club', 'a program is not a club');
select lives_ok($$ insert into public.club_members (club_id, profile_id)
  values ('51051051-5105-4105-8105-510510510521', auth.uid()) $$, 'any signed-in person joins free');
select ok(public.can_read_channel((select chan from book)), 'joined: channel open');
select ok(not public.can_moderate_channel((select chan from book)), 'members do not moderate');
select tests.authenticate_as('cl-buyer');
select ok(not public.can_read_channel((select chan from book)), 'buyers of the space are not club members');
select is((select count(*)::int from public.club_members), 0, 'members are private to other people');
select tests.authenticate_as('cl-other');
select ok(not public.can_read_channel((select chan from book)), 'other space owner cannot read');
select is((select count(*)::int from public.club_members where club_id = '51051051-5105-4105-8105-510510510521'), 0,
  'other space owner sees no members');
select tests.authenticate_as('cl-staff');
select is((select count(*)::int from public.club_members where club_id = '51051051-5105-4105-8105-510510510521'), 1, 'staff see members');
select ok(public.can_moderate_channel((select chan from book)), 'staff moderate');

-- Unpublish hides, leave closes
update public.products set status = 'draft' where id = '51051051-5105-4105-8105-510510510521';
select tests.authenticate_as('cl-reader');
select ok(not public.can_read_channel((select chan from book)), 'unpublished: closed for members');
select tests.authenticate_as('cl-staff');
update public.products set status = 'published' where id = '51051051-5105-4105-8105-510510510521';
select tests.authenticate_as('cl-reader');
delete from public.club_members where club_id = '51051051-5105-4105-8105-510510510521' and profile_id = auth.uid();
select ok(not public.can_read_channel((select chan from book)), 'left: channel closed');

-- Guards
reset role;
insert into public.offers (id, space_id, slug, title, price_cents, currency) values
  ('51051051-5105-4105-8105-510510510530', '51051051-5105-4105-8105-510510510510', 'cl-o', 'O', 100, 'EUR');
select throws_ok($$ insert into public.offer_products (offer_id, product_id)
  values ('51051051-5105-4105-8105-510510510530', '51051051-5105-4105-8105-510510510521') $$,
  '23514', 'clubs are not sold in offers', 'offer refuses a club');
select throws_ok($$ insert into public.access_groups (community_id, title, space_id, club_id) values
  ((select hub from ids), 'Wrong', '51051051-5105-4105-8105-510510510519', '51051051-5105-4105-8105-510510510521') $$,
  '23514', 'club group needs a club of its space', 'club group stays in its space');

-- Member data
insert into public.club_members (club_id, profile_id)
  values ('51051051-5105-4105-8105-510510510521', tests.get_supabase_uid('cl-reader'));
select is(public.member_space_data('51051051-5105-4105-8105-510510510510', tests.get_supabase_uid('cl-reader')) #>> '{clubs,0,club}',
  'Reading club', 'export lists clubs');
select lives_ok($$ select public.erase_member_space('51051051-5105-4105-8105-510510510510', tests.get_supabase_uid('cl-reader')) $$, 'erase runs');
select is((select count(*)::int from public.club_members where profile_id = tests.get_supabase_uid('cl-reader')), 0, 'erase leaves clubs');

-- Delete
insert into public.posts (channel_id, author_id, body) values ((select chan from book), tests.get_supabase_uid('cl-staff'), 'hi');
insert into public.meetups (community_id, access_group_id, title, location, starts_at, ends_at)
  values ((select hub from ids), (select grp from book), 'Chapter 1', 'https://zoom.us/j/1', now() + interval '1 day', now() + interval '25 hours');
select tests.authenticate_as('cl-staff');
delete from public.products where id = '51051051-5105-4105-8105-510510510521';
reset role;
select ok(not exists (select 1 from public.access_groups where id = (select grp from book))
  and not exists (select 1 from public.channels where id = (select chan from book)), 'delete club removes group, channel, meetings');
delete from public.spaces where id = '51051051-5105-4105-8105-510510510510';
select ok(not exists (select 1 from public.access_groups where space_id = '51051051-5105-4105-8105-510510510510'),
  'delete space removes its groups and channels');

select * from finish(true);
rollback;
