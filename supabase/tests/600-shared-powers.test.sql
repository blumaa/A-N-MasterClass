-- Shared powers (G46-G48): every admin runs the shared parts of their organization, no admin runs another's space
-- or groups; history; making, opening and hiding spaces.
begin;
select no_plan();

do $$
begin
  perform tests.create_supabase_user('sh-root', 'sh-root@sqltest.dev');
  perform tests.create_supabase_user('sh-ann', 'sh-ann@sqltest.dev');
  perform tests.create_supabase_user('sh-bob', 'sh-bob@sqltest.dev');
  perform tests.create_supabase_user('sh-cat', 'sh-cat@sqltest.dev');
  perform tests.create_supabase_user('sh-helper', 'sh-helper@sqltest.dev');
  perform tests.create_supabase_user('sh-buyer', 'sh-buyer@sqltest.dev');
  update public.profiles set is_platform_admin = true where id = tests.get_supabase_uid('sh-root');
end $$;
select tests.authenticate_as('sh-root');
select public.create_organization('sh-o', 'Org O');
select public.create_organization('sh-p', 'Org P');
reset role;
create temp table t as select
  (select id from public.spaces where slug = 'sh-o') as o, (select id from public.spaces where slug = 'sh-p') as p,
  '60060060-6006-4006-8006-60060060000a'::uuid as sa, '60060060-6006-4006-8006-60060060000b'::uuid as sb, '60060060-6006-4006-8006-60060060000c'::uuid as sc,
  '60060060-6006-4006-8006-6006006000a1'::uuid as ga, '60060060-6006-4006-8006-6006006000a2'::uuid as gb, '60060060-6006-4006-8006-6006006000a3'::uuid as gs,
  '60060060-6006-4006-8006-6006006000c1'::uuid as ca, '60060060-6006-4006-8006-6006006000c2'::uuid as cb, '60060060-6006-4006-8006-6006006000c3'::uuid as cs,
  '60060060-6006-4006-8006-6006006000d1'::uuid as prog;
alter table t add column co uuid, add column cp uuid;
update t set co = public.organization_community(o), cp = public.organization_community(p);
grant select on t to public;
insert into public.spaces (id, slug, name, status, organization_id)
  select sa, 'sh-a', 'Space A', 'live', o from t union all select sb, 'sh-b', 'Space B', 'live', o from t union all select sc, 'sh-c', 'Space C', 'live', p from t;
insert into public.person_profiles (organization_id, profile_id, display_name)
  select o, tests.get_supabase_uid('sh-ann'), 'Ann' from t union all select o, tests.get_supabase_uid('sh-bob'), 'Bob' from t union all
  select o, tests.get_supabase_uid('sh-helper'), 'Helper' from t union all select o, tests.get_supabase_uid('sh-buyer'), 'Buyer' from t union all
  select p, tests.get_supabase_uid('sh-cat'), 'Cat' from t;
insert into public.space_members (space_id, profile_id, role)
  select sa, tests.get_supabase_uid('sh-ann'), 'owner' from t union all select sb, tests.get_supabase_uid('sh-bob'), 'owner' from t union all
  select sa, tests.get_supabase_uid('sh-helper'), 'assistant' from t union all select sc, tests.get_supabase_uid('sh-cat'), 'owner' from t;
insert into public.access_groups (id, community_id, title, space_id)
  select ga, co, 'A people', sa from t union all select gb, co, 'B people', sb from t union all select gs, co, 'Shared closed', null from t;
insert into public.channels (id, community_id, title, access_group_id, privacy)
  select ca, co, 'A talk', ga, 'public' from t union all select cb, co, 'B talk', gb, 'public' from t union all select cs, co, 'Picked', gs, 'private' from t;
insert into public.products (id, space_id, kind, slug, title, status) select prog, sa, 'program', 'sh-prog', 'Prog A', 'published' from t;
insert into public.grants (product_id, profile_id, source) select prog, tests.get_supabase_uid('sh-buyer'), 'manual' from t;
delete from public.change_log;

-- Shared parts.
select tests.authenticate_as('sh-ann');
select is((select public.space_role(o) from t), 'shared', 'admin of a space: shared role on its organization');
select is((select public.space_role(sb) from t), null, 'no role in the other space');
select ok((select public.has_capability(o, 'branding.manage') and public.has_capability(o, 'site.edit') and public.has_capability(o, 'community.edit') from t), 'edits front page, look, community');
select ok((select not (public.has_capability(o, 'staff.manage') or public.has_capability(o, 'payments.manage') or public.has_capability(o, 'products.edit')
  or public.has_capability(o, 'customers.manage')) from t), 'nothing more there');
select ok((select not (public.has_capability(sb, 'products.edit') or public.has_capability(sb, 'settings.manage')) from t), 'and nothing in space B');
select ok((select not public.has_capability(p, 'site.edit') and not public.can_edit_community(cp) from t), 'nothing in another organization');
update public.spaces set name = 'Org O2' where id = (select o from t);
select is((select name from public.spaces, t where id = o), 'Org O2', 'renames the organization');
select throws_ok($$ update public.spaces set slug = 'sh-o2' where id = (select o from t) $$, '42501', null, 'not its address');
select throws_ok($$ update public.spaces set status = 'archived' where id = (select o from t) $$, '42501', null, 'does not close it');
update public.products set title = 'Our community' where id = (select co from t);
select is((select title from public.products, t where id = co), 'Our community', 'renames the community');

select throws_ok($$ update public.products set status = 'draft' where id = (select co from t) $$, '42501', null, 'does not take the community off line');
select set_eq($$ select n.display_name from t, public.community_roster(t.co) r join public.person_profiles n on n.profile_id = r.profile_id where r.role = 'shared' and n.organization_id = t.o $$, array['Ann', 'Bob'], 'the community shows both admins');

-- Groups.
select ok((select public.can_edit_community(co) from t), 'edits community settings');
select set_eq($$ select title from public.channels, t where community_id = co $$, array['General', 'A talk', 'Picked'], 'sees shared groups and own, not those of B');
update public.channels set title = 'General 2' where community_id = (select co from t) and title = 'General';
select is((select count(*)::int from public.channels, t where community_id = co and title = 'General 2'), 1, 'edits a shared group');
select lives_ok($$ insert into public.channels (community_id, title, access_group_id) select co, 'New shared', gs from t $$, 'adds a shared group');
select throws_ok($$ insert into public.channels (community_id, title, access_group_id) select co, 'Into B', gb from t $$, '42501', null, 'adds nothing to B');
update public.channels set title = 'Mine' where id = (select cb from t);
delete from public.channels where id = (select cb from t);
update public.access_groups set title = 'Mine' where id = (select gb from t);
reset role;
select is((select title from public.channels, t where id = cb), 'B talk', 'group of B untouched');
select is((select title from public.access_groups, t where id = gb), 'B people', 'access level of B untouched');
select ok((select not public.can_moderate_channel_of(cb, tests.get_supabase_uid('sh-ann')) from t), 'does not moderate B');
select tests.authenticate_as('sh-ann');
select lives_ok($$ insert into public.channel_members (channel_id, profile_id) select cs, tests.get_supabase_uid('sh-buyer') from t $$, 'picks people for a shared closed group');
select tests.authenticate_as('sh-helper');
select is((select public.space_role(o) from t), null, 'an assistant has no shared power');
select ok((select not public.can_edit_community(co) from t), 'nor edits the community');

-- History.
select tests.authenticate_as('sh-bob');
select results_eq($$ select actor_name, action, label, changes from public.change_log where what = 'spaces' $$,
  $$ values ('Ann', 'changed', 'Org O2', '[{"field": "name", "from": "Org O", "to": "Org O2"}]'::jsonb) $$, 'the other admin sees who renamed it');
select is((select count(*)::int from public.change_log where what = 'channels' and label in ('General 2', 'New shared')), 2, 'and group changes');
select tests.authenticate_as('sh-ann');
insert into public.meetups (community_id, access_group_id, title, location, time_zone, starts_at, ends_at)
  select co, gs, 'Shared evening', 'https://meet.example.com/a', 'UTC', now() + interval '1 day', now() + interval '25 hours' from t;
select tests.authenticate_as('sh-bob');
select is((select count(*)::int from public.change_log where what = 'meetups' and label = 'Shared evening'), 1, 'and shared meetings');
select tests.authenticate_as('sh-cat');
select is((select count(*)::int from public.change_log), 0, 'another organization sees none of it');
select tests.authenticate_as('sh-buyer');
select is((select count(*)::int from public.change_log), 0, 'members see no history');
select throws_ok($$ insert into public.change_log (organization_id, by_platform, action, what) select o, false, 'added', 'x' from t $$, '42501', null, 'nobody writes it by hand');

select tests.authenticate_as('sh-ann');
update public.products set title = 'Prog A2' where id = (select prog from t);
select is((select count(*)::int from public.change_log where what = 'products' and label = 'Prog A2'), 0, 'work in an own space is not recorded');
select tests.authenticate_as('sh-root');
update public.products set title = 'Prog A3' where id = (select prog from t);
insert into public.lessons (id, space_id, title) select '60060060-6006-4006-8006-6006006000f1', sa, 'Lesson A' from t;
insert into public.program_lessons (program_id, lesson_id, position) select prog, '60060060-6006-4006-8006-6006006000f1', 0 from t;
delete from public.space_members where space_id = (select sa from t) and profile_id = tests.get_supabase_uid('sh-helper');
select tests.authenticate_as('sh-ann');
select results_eq($$ select what, action, label, by_platform from public.change_log, t where space_id = sa order by what $$,
  $$ values ('lessons', 'added', 'Lesson A', true), ('products', 'changed', 'Prog A3', true), ('program_lessons', 'added', 'Lesson A', true), ('space_members', 'removed', 'Helper', true) $$, 'the platform owner''s work there is');
select tests.authenticate_as('sh-bob');
select is((select count(*)::int from public.change_log, t where space_id = sa), 0, 'and stays with that space');

-- Removed words.
reset role;
insert into public.posts (id, channel_id, author_id, body)
  select '60060060-6006-4006-8006-6006006000e1', (select id from public.channels where community_id = co and title = 'General 2'), tests.get_supabase_uid('sh-buyer'), 'Rude words' from t;
select tests.authenticate_as('sh-ann');
delete from public.posts where id = '60060060-6006-4006-8006-6006006000e1';
select tests.authenticate_as('sh-bob');
select results_eq($$ select actor_name, action, label from public.change_log where what = 'posts' $$, $$ values ('Ann', 'removed', 'Rude words') $$, 'a removed post is recorded');

-- Spaces.
select tests.authenticate_as('sh-ann');
select lives_ok($$ select public.create_own_space((select o from t), 'sh-new', 'New', 'Ann') $$, 'an admin makes a space');
select is((select status || '/' || public.space_role(id) from public.spaces where slug = 'sh-new'), 'draft/owner', 'a draft of their own');
select throws_ok($$ select public.create_own_space((select p from t), 'sh-nope', 'No', 'Ann') $$, '42501', null, 'not in another organization');
select throws_ok($$ update public.spaces set status = 'live' where slug = 'sh-new' $$, '23514', 'the space has no web address yet', 'no address: not live');
select tests.authenticate_as('sh-bob');
select is((select count(*)::int from public.spaces where slug = 'sh-new'), 0, 'the other admin does not see the draft');
select tests.authenticate_as('sh-buyer');
select throws_ok($$ select public.create_own_space((select o from t), 'sh-nope', 'No', 'B') $$, '42501', null, 'members make no spaces');
reset role;
insert into public.space_domains (host, space_id) select 'sh-o.vercel.app', o from t;
select ok(not public.has_address((select id from public.spaces where slug = 'sh-new')), 'a free address gives nothing to its spaces');
insert into public.space_domains (host, space_id) select 'sh-o.example.com', o from t;
insert into public.organization_mail (organization_id, host, port, address, secret_id)
  select o, 'smtp.example.com', 465, 'o@example.com', gen_random_uuid() from t;
select tests.authenticate_as('sh-ann');
select lives_ok($$ update public.spaces set status = 'live' where slug = 'sh-new' $$, 'an own domain does');
select throws_ok($$ update public.spaces set status = 'draft' where slug = 'sh-new' $$, '23514', null, 'never a draft again');

-- Hiding.
select lives_ok($$ update public.spaces set status = 'archived' where id = (select sa from t) $$, 'an admin hides their space');
select tests.authenticate_as('sh-buyer');
select is((select count(*)::int from public.spaces, t where id = sa), 1, 'a buyer still gets in');
select tests.authenticate_as('sh-cat');
select is((select count(*)::int from public.spaces, t where id = sa), 0, 'others do not');

select * from finish(true);
rollback;
