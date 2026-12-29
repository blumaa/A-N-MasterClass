-- INSERT ... RETURNING (what supabase-js .insert().select() sends) must pass the SELECT policy.
-- A read policy that looks its own row up by id cannot see the new row: the insert fails with 42501.
begin;
select plan(9);
select tests.one_organization();

do $$
declare
  s uuid := '35000000-0000-4000-8000-00000000000a';
  comm uuid := '35000000-0000-4000-8000-000000000c01';
  m uuid;
begin
  perform tests.create_supabase_user('ret-owner');
  perform tests.create_supabase_user('ret-member');
  m := tests.get_supabase_uid('ret-member');
  insert into public.spaces (id, slug, name, status) values (s, 'sqltest-returning', 'SQL test', 'live');
  insert into public.space_members values (s, tests.get_supabase_uid('ret-owner'), 'owner', now());
  insert into public.person_profiles (profile_id, display_name) values (m, 'Member');
  insert into public.space_profiles (space_id, profile_id) values (s, m);
  insert into public.products (id, space_id, kind, slug, title, status) values (comm, s, 'community', 'community', 'C', 'published');
  insert into public.grants (product_id, profile_id, source) values (comm, m, 'manual');
  insert into public.channels (id, community_id, title, kind) values ('35000000-0000-4000-8000-000000000e01', comm, 'Feed', 'feed');
end $$;

create temp table g (id uuid) on commit drop;
insert into g select id from public.access_groups where community_id = '35000000-0000-4000-8000-000000000c01' and is_default;
grant select on g to authenticated;

-- Staff
select tests.authenticate_as('ret-owner');
select lives_ok($$ insert into public.channels (id, community_id, title, kind)
  values ('35000000-0000-4000-8000-000000000e02', '35000000-0000-4000-8000-000000000c01', 'Second', 'feed') returning id $$,
  'staff creates a channel and reads it back');
select lives_ok($$ insert into public.posts (id, channel_id, author_id, body)
  values ('35000000-0000-4000-8000-000000000f01', '35000000-0000-4000-8000-000000000e01', auth.uid(), 'owner post') returning id $$,
  'staff posts and reads the post back');
select lives_ok(format($$ insert into public.challenges (community_id, access_group_id, title, starts_at, ends_at)
  values ('35000000-0000-4000-8000-000000000c01', '%s', 'Challenge', now(), now() + interval '7 days') returning id $$, (select id from g)),
  'staff creates a challenge and reads it back');
select lives_ok(format($$ insert into public.meetups (community_id, access_group_id, title, location, starts_at, ends_at)
  values ('35000000-0000-4000-8000-000000000c01', '%s', 'Meetup', 'https://example.com/m', now() + interval '1 day', now() + interval '1 day 1 hour') returning id $$, (select id from g)),
  'staff creates a meetup and reads it back');

-- Member
select tests.authenticate_as('ret-member');
select lives_ok($$ insert into public.posts (id, channel_id, author_id, body)
  values ('35000000-0000-4000-8000-000000000f02', '35000000-0000-4000-8000-000000000e01', auth.uid(), 'member post') returning id $$,
  'member posts and reads the post back');
select lives_ok($$ insert into public.comments (space_id, target_type, target_id, author_id, body)
  values ('35000000-0000-4000-8000-00000000000a', 'post', '35000000-0000-4000-8000-000000000f01', auth.uid(), 'nice') returning id $$,
  'member comments and reads the comment back');
select is((select count(*)::int from public.posts where channel_id = '35000000-0000-4000-8000-000000000e01'), 2,
  'member reads both posts');

-- Read rules still hold after the rewrite.
select tests.authenticate_as_service_role();
update public.posts set hidden_at = now() where id = '35000000-0000-4000-8000-000000000f01';
select tests.authenticate_as('ret-member');
select is((select count(*)::int from public.posts where id = '35000000-0000-4000-8000-000000000f01'), 0,
  'member does not read a hidden post');
select tests.authenticate_as('ret-owner');
select is((select count(*)::int from public.posts where id = '35000000-0000-4000-8000-000000000f01'), 1,
  'staff reads a hidden post');

select * from finish(true);
rollback;
