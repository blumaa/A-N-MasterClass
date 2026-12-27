-- Community roster: members see who is in their community (directory, DM targets, mentions, receivers).
-- Grants stay private; community_roster returns ids + space role only, and only to readers of the community.
-- Space participants see their space's staff list (DM the owner, notify moderators).
begin;
select plan(8);
select tests.one_organization();

do $$
declare
  s uuid := '36000000-0000-4000-8000-00000000000a';
  other_space uuid := '36000000-0000-4000-8000-00000000000b';
  comm uuid := '36000000-0000-4000-8000-000000000c01';
  prog uuid := '36000000-0000-4000-8000-000000000c02';
begin
  perform tests.create_supabase_user('ros-owner');
  perform tests.create_supabase_user('ros-admin');
  perform tests.create_supabase_user('ros-assistant');
  perform tests.create_supabase_user('ros-support');
  perform tests.create_supabase_user('ros-m1');
  perform tests.create_supabase_user('ros-m2');
  perform tests.create_supabase_user('ros-expired');
  perform tests.create_supabase_user('ros-prog');
  perform tests.create_supabase_user('ros-stranger');
  insert into public.spaces (id, slug, name, status) values
    (s, 'sqltest-roster', 'Roster', 'live'), (other_space, 'sqltest-roster-2', 'Other', 'live');
  insert into public.space_members values
    (s, tests.get_supabase_uid('ros-owner'), 'owner', now()),
    (s, tests.get_supabase_uid('ros-admin'), 'admin', now()),
    (s, tests.get_supabase_uid('ros-assistant'), 'assistant', now()),
    (s, tests.get_supabase_uid('ros-support'), 'support', now()),
    (other_space, tests.get_supabase_uid('ros-stranger'), 'owner', now());
  insert into public.products (id, space_id, kind, slug, title, status) values
    (comm, s, 'community', 'community', 'C', 'published'),
    (prog, s, 'program', 'program', 'P', 'published');
  insert into public.space_member_communities (community_id, profile_id) values (comm, tests.get_supabase_uid('ros-assistant'));
  insert into public.grants (product_id, profile_id, source) values
    (comm, tests.get_supabase_uid('ros-m1'), 'manual'),
    (comm, tests.get_supabase_uid('ros-m2'), 'manual'),
    (prog, tests.get_supabase_uid('ros-prog'), 'manual');
  insert into public.grants (product_id, profile_id, source, expires_at) values
    (comm, tests.get_supabase_uid('ros-expired'), 'manual', now() - interval '1 day');
end $$;

create temp table who (name text, id uuid) on commit drop;
insert into who select n, tests.get_supabase_uid(n)
  from unnest(array['ros-owner', 'ros-admin', 'ros-assistant', 'ros-m1', 'ros-m2', 'ros-prog']) n;
grant select on who to authenticated, anon;

select tests.authenticate_as('ros-m1');
select set_eq($$ select profile_id from public.community_roster('36000000-0000-4000-8000-000000000c01') $$,
  $$ select id from who $$, 'roster: staff who reach the community + active grant holders of any product in the space');
select is((select role from public.community_roster('36000000-0000-4000-8000-000000000c01') where profile_id = (select id from who where name = 'ros-owner')),
  'owner', 'roster carries the space role of staff');
select is((select role from public.community_roster('36000000-0000-4000-8000-000000000c01') where profile_id = auth.uid()),
  null, 'plain members have no role');
select is((select count(*)::int from public.space_members where space_id = '36000000-0000-4000-8000-00000000000a'), 4,
  'member reads the staff list of their space');

select tests.authenticate_as('ros-prog');
select isnt_empty($$ select 1 from public.community_roster('36000000-0000-4000-8000-000000000c01') $$,
  'program buyer in the space reads the roster (G29)');

select tests.authenticate_as('ros-stranger');
select is_empty($$ select 1 from public.space_members where space_id = '36000000-0000-4000-8000-00000000000a' $$,
  'staff of another space read no staff list here');
select is_empty($$ select 1 from public.community_roster('36000000-0000-4000-8000-000000000c01') $$,
  'stranger reads no roster');

select tests.clear_authentication();
select is_empty($$ select 1 from public.community_roster('36000000-0000-4000-8000-000000000c01') $$,
  'anon reads no roster');

select * from finish(true);
rollback;
