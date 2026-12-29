-- G32 step 3: staff of a space run the meetings of their clubs (hub meetups in the club group).
begin;
select plan(20);
select tests.one_organization();

create temp table ids as select
  (select p.id from public.products p join public.spaces s on s.id = p.space_id
    where s.slug = 'discover' and p.kind = 'community') as hub;
grant select on ids to authenticated, anon;

do $$
begin
  perform tests.create_supabase_user('cm-staff', 'cm-staff@sqltest.dev');
  perform tests.create_supabase_user('cm-support', 'cm-support@sqltest.dev');
  perform tests.create_supabase_user('cm-other', 'cm-other@sqltest.dev');
  perform tests.create_supabase_user('cm-member', 'cm-member@sqltest.dev');
  insert into public.person_profiles (profile_id, display_name) select tests.get_supabase_uid(n), n from unnest(array['cm-staff', 'cm-support', 'cm-other', 'cm-member']) n;
  insert into public.spaces (id, slug, name) values
    ('53053053-5305-4305-8305-530530530530', 'cm-space', 'CM'),
    ('53053053-5305-4305-8305-530530530539', 'cm-other', 'CM Other');
  insert into public.space_members (space_id, profile_id, role) values
    ('53053053-5305-4305-8305-530530530530', tests.get_supabase_uid('cm-staff'), 'assistant'),
    ('53053053-5305-4305-8305-530530530530', tests.get_supabase_uid('cm-support'), 'support'),
    ('53053053-5305-4305-8305-530530530539', tests.get_supabase_uid('cm-other'), 'owner');
  insert into public.products (id, space_id, kind, slug, title, status)
    values ('53053053-5305-4305-8305-530530530531', '53053053-5305-4305-8305-530530530530', 'club', 'cm-book', 'Book club', 'published');
  insert into public.club_members (club_id, profile_id)
    values ('53053053-5305-4305-8305-530530530531', tests.get_supabase_uid('cm-member'));
end $$;
create temp table book as select id as grp from public.access_groups where club_id = '53053053-5305-4305-8305-530530530531';
grant select on book to authenticated, anon;

-- Create
select tests.authenticate_as('cm-staff');
select lives_ok($$ insert into public.meetups (id, community_id, access_group_id, title, location, time_zone, starts_at, ends_at, repeat_freq, repeat_count)
  values ('53053053-5305-4305-8305-530530530540', (select hub from ids), (select grp from book), 'Chapter 1', 'https://zoom.us/j/1', 'UTC',
    now() + interval '1 day', now() + interval '25 hours', 'daily', 4) $$, 'staff add a club meeting');
select throws_ok($$ insert into public.meetups (community_id, access_group_id, title, location, starts_at, ends_at)
  values ((select hub from ids), public.default_group((select hub from ids)), 'All', 'https://zoom.us/j/1', now(), now() + interval '1 hour') $$,
  '42501', null, 'not a meetup of the whole community');
select throws_ok($$ insert into public.challenges (community_id, access_group_id, title, starts_at, ends_at)
  values ((select hub from ids), (select grp from book), 'C', now(), now() + interval '1 hour') $$, '42501', null, 'no challenges');
select is(public.meetup_join_url('53053053-5305-4305-8305-530530530540'), 'https://zoom.us/j/1', 'staff see the link any time');

-- Member
select tests.authenticate_as('cm-member');
select ok(public.can_read_meetup('53053053-5305-4305-8305-530530530540'), 'member sees the meeting');
select is(public.meetup_join_url('53053053-5305-4305-8305-530530530540'), null, 'member: link only near the start');
select lives_ok($$ insert into public.meetup_rsvps (meetup_id, profile_id, occurrence)
  values ('53053053-5305-4305-8305-530530530540', auth.uid(), 2) $$, 'member RSVPs');
update public.meetups set title = 'Hacked' where id = '53053053-5305-4305-8305-530530530540';
select is((select title from public.meetups where id = '53053053-5305-4305-8305-530530530540'), 'Chapter 1', 'member cannot edit');

-- Others
select tests.authenticate_as('cm-other');
select ok(not public.can_edit_meetup('53053053-5305-4305-8305-530530530540'), 'other space cannot edit');
select ok(not public.can_read_meetup('53053053-5305-4305-8305-530530530540'), 'other space cannot see it');
select throws_ok($$ select public.split_meetup('53053053-5305-4305-8305-530530530540', 1) $$, '42501', 'meetup not found', 'other space cannot split');
select tests.authenticate_as('cm-support');
select ok(not public.can_edit_meetup('53053053-5305-4305-8305-530530530540'), 'support has no products.edit');

-- Staff edit dates
select tests.authenticate_as('cm-staff');
select is((select count(*)::int from public.meetup_rsvps where meetup_id = '53053053-5305-4305-8305-530530530540'), 1, 'staff see RSVPs');
select lives_ok($$ insert into public.meetup_occurrences (meetup_id, occurrence, cancelled)
  values ('53053053-5305-4305-8305-530530530540', 1, true) $$, 'staff cancel one date');
select lives_ok($$ select public.split_meetup('53053053-5305-4305-8305-530530530540', 2) $$, 'staff split the series');
update public.meetups set title = 'Chapter one' where id = '53053053-5305-4305-8305-530530530540';
select is((select title from public.meetups where id = '53053053-5305-4305-8305-530530530540'), 'Chapter one', 'staff edit');
delete from public.meetups where access_group_id = (select grp from book);
select is((select count(*)::int from public.meetups where access_group_id = (select grp from book)), 0, 'staff delete');

-- Leave: RSVPs to coming dates go, past ones stay
reset role;
insert into public.meetups (id, community_id, access_group_id, title, location, time_zone, starts_at, ends_at) values
  ('53053053-5305-4305-8305-530530530541', (select hub from ids), (select grp from book), 'Next', 'https://zoom.us/j/1', 'UTC', now() + interval '1 day', now() + interval '25 hours'),
  ('53053053-5305-4305-8305-530530530542', (select hub from ids), (select grp from book), 'Soon over', 'https://zoom.us/j/1', 'UTC', now() - interval '1 hour', now() + interval '1 hour');
insert into public.meetup_rsvps (meetup_id, profile_id) values
  ('53053053-5305-4305-8305-530530530541', tests.get_supabase_uid('cm-member')),
  ('53053053-5305-4305-8305-530530530542', tests.get_supabase_uid('cm-member'));
update public.meetups set starts_at = now() - interval '3 hours', ends_at = now() - interval '2 hours' where id = '53053053-5305-4305-8305-530530530542';
select tests.authenticate_as('cm-member');
delete from public.club_members where profile_id = auth.uid();
select is((select count(*)::int from public.club_members where profile_id = auth.uid()), 0, 'member leaves');
reset role;
select is((select count(*)::int from public.meetup_rsvps where meetup_id = '53053053-5305-4305-8305-530530530541'), 0, 'coming RSVP dropped');
select is((select count(*)::int from public.meetup_rsvps where meetup_id = '53053053-5305-4305-8305-530530530542'), 1, 'past RSVP kept');

select * from finish(true);
rollback;
