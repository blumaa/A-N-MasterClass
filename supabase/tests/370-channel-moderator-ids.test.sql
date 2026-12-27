-- Report receivers: channel_moderator_ids(channel) = everyone can_moderate_channel() is true for.
-- Same rule as the caller-bound version (one body, *_of(…, who)). Readers of the channel only.
begin;
select plan(7);
select tests.one_organization();

do $$
declare
  s uuid := '37000000-0000-4000-8000-00000000000a';
  comm uuid := '37000000-0000-4000-8000-000000000c01';
begin
  perform tests.create_supabase_user('cmi-owner');
  perform tests.create_supabase_user('cmi-admin');
  perform tests.create_supabase_user('cmi-assistant');
  perform tests.create_supabase_user('cmi-support');
  perform tests.create_supabase_user('cmi-mod');
  perform tests.create_supabase_user('cmi-expired-mod');
  perform tests.create_supabase_user('cmi-member');
  perform tests.create_supabase_user('cmi-stranger');
  insert into public.spaces (id, slug, name, status) values (s, 'sqltest-cmi', 'CMI', 'live');
  insert into public.space_members values
    (s, tests.get_supabase_uid('cmi-owner'), 'owner', now()),
    (s, tests.get_supabase_uid('cmi-admin'), 'admin', now()),
    (s, tests.get_supabase_uid('cmi-assistant'), 'assistant', now()),
    (s, tests.get_supabase_uid('cmi-support'), 'support', now());
  insert into public.products (id, space_id, kind, slug, title, status) values
    (comm, s, 'community', 'community', 'C', 'published');
  insert into public.grants (product_id, profile_id, source) values
    (comm, tests.get_supabase_uid('cmi-mod'), 'manual'),
    (comm, tests.get_supabase_uid('cmi-expired-mod'), 'manual'),
    (comm, tests.get_supabase_uid('cmi-member'), 'manual');
  insert into public.channels (id, community_id, title, kind, position) values
    ('37000000-0000-4000-8000-0000000000e1', comm, 'Feed A', 'feed', 0),
    ('37000000-0000-4000-8000-0000000000e2', comm, 'Feed B', 'feed', 1);
  insert into public.channel_moderators values
    ('37000000-0000-4000-8000-0000000000e1', tests.get_supabase_uid('cmi-mod')),
    ('37000000-0000-4000-8000-0000000000e1', tests.get_supabase_uid('cmi-expired-mod'));
  update public.grants set expires_at = now() - interval '1 day'
    where product_id = comm and profile_id = tests.get_supabase_uid('cmi-expired-mod');
end $$;

create temp table who (name text, id uuid) on commit drop;
insert into who select n, tests.get_supabase_uid(n)
  from unnest(array['cmi-owner', 'cmi-admin', 'cmi-mod', 'cmi-member', 'cmi-assistant']) n;
grant select on who to authenticated, anon;

select ok(public.can_moderate_channel_of('37000000-0000-4000-8000-0000000000e1', tests.get_supabase_uid('cmi-mod'))
  and not public.can_moderate_channel_of('37000000-0000-4000-8000-0000000000e1', tests.get_supabase_uid('cmi-member')),
  'can_moderate_channel_of answers for another profile');

select tests.authenticate_as('cmi-member');
select set_eq($$ select public.channel_moderator_ids('37000000-0000-4000-8000-0000000000e1') $$,
  $$ select id from who where name in ('cmi-owner', 'cmi-admin', 'cmi-mod') $$,
  'staff with community.moderate who reach it, plus picked moderators who still read the channel');
select set_eq($$ select public.channel_moderator_ids('37000000-0000-4000-8000-0000000000e2') $$,
  $$ select id from who where name in ('cmi-owner', 'cmi-admin') $$,
  'picked moderators count only in their channel');
select throws_ok($$ select public.member_groups_of('37000000-0000-4000-8000-000000000c01', auth.uid()) $$,
  '42501', null, 'per-profile helpers closed to browser roles (grants stay private)');

-- Wrappers keep the caller-bound answer.
select tests.authenticate_as('cmi-mod');
select ok(public.can_moderate_channel('37000000-0000-4000-8000-0000000000e1'), 'caller-bound wrapper: picked moderator');

select tests.authenticate_as('cmi-stranger');
select is_empty($$ select public.channel_moderator_ids('37000000-0000-4000-8000-0000000000e1') $$,
  'non-readers get no list');

select tests.clear_authentication();
select is_empty($$ select public.channel_moderator_ids('37000000-0000-4000-8000-0000000000e1') $$,
  'anon gets no list');

select * from finish(true);
rollback;
