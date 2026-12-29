-- Organizations (G45): two organizations are two unrelated sites. Own profiles, own community, own moderators.
-- Only the platform owner makes organizations and moves spaces.
begin;
select plan(42);

do $$
begin
  perform tests.create_supabase_user('og-root', 'og-root@sqltest.dev');
  perform tests.create_supabase_user('og-owner-a', 'og-owner-a@sqltest.dev');
  perform tests.create_supabase_user('og-owner-b', 'og-owner-b@sqltest.dev');
  perform tests.create_supabase_user('og-member-a', 'og-member-a@sqltest.dev');
  perform tests.create_supabase_user('og-member-b', 'og-member-b@sqltest.dev');
  perform tests.create_supabase_user('og-both', 'og-both@sqltest.dev');
  perform tests.create_supabase_user('og-none', 'og-none@sqltest.dev');
  update public.profiles set is_platform_admin = true where id = tests.get_supabase_uid('og-root');
end $$;

-- Making organizations.
select tests.authenticate_as('og-owner-a');
select throws_ok($$ select public.create_organization('og-x', 'X') $$, '42501', null, 'only the platform owner makes an organization');
select tests.authenticate_as('og-root');
select lives_ok($$ select public.create_organization('og-a', 'Org A') $$, 'platform owner makes organization A');
select lives_ok($$ select public.create_organization('og-b', 'Org B') $$, 'platform owner makes organization B');
reset role;
create temp table t as select
  (select id from public.spaces where slug = 'og-a') as a, (select id from public.spaces where slug = 'og-b') as b,
  '59059059-5905-4905-8905-59059059000a'::uuid as sa, '59059059-5905-4905-8905-59059059000b'::uuid as sb,
  '59059059-5905-4905-8905-5905905900c1'::uuid as club;
create temp table c as select public.organization_community(a) as a, public.organization_community(b) as b from t;
grant select on t, c to public;
select ok((select public.is_hub_space(a) from t), 'an organization is its own hub');
select is((select count(*)::int from public.channels ch, c where ch.community_id = c.a), 1, 'its community has a first group');

select throws_ok($$ insert into public.spaces (slug, name) values ('og-lost', 'Lost') $$, '23502', null, 'a space needs an organization');
insert into public.spaces (id, slug, name, status, organization_id) select sa, 'og-sa', 'Space A', 'live', a from t;
insert into public.spaces (id, slug, name, status, organization_id) select sb, 'og-sb', 'Space B', 'live', b from t;
select throws_ok($$ insert into public.spaces (slug, name, organization_id) select 'og-deep', 'Deep', sa from t $$,
  '23514', null, 'a space is never inside another space');
insert into public.space_members (space_id, profile_id, role)
  select sa, tests.get_supabase_uid('og-owner-a'), 'owner' from t union all
  select sb, tests.get_supabase_uid('og-owner-b'), 'owner' from t;
insert into public.person_profiles (organization_id, profile_id, display_name)
  select a, tests.get_supabase_uid('og-owner-a'), 'Owner A' from t union all
  select b, tests.get_supabase_uid('og-owner-b'), 'Owner B' from t union all
  select a, tests.get_supabase_uid('og-member-a'), 'Member A' from t union all
  select b, tests.get_supabase_uid('og-member-b'), 'Member B' from t union all
  select a, tests.get_supabase_uid('og-both'), 'Both in A' from t union all
  select b, tests.get_supabase_uid('og-both'), 'Both in B' from t;
select throws_ok($$ insert into public.person_profiles (organization_id, profile_id, display_name)
  select sa, tests.get_supabase_uid('og-none'), 'X' from t $$, '23514', null, 'a profile belongs to an organization, not a space');

-- Community.
insert into public.posts (channel_id, author_id, body)
  select (select id from public.channels where community_id = c.a), tests.get_supabase_uid('og-member-a'), 'og hello a' from c union all
  select (select id from public.channels where community_id = c.b), tests.get_supabase_uid('og-member-b'), 'og hello b' from c;
select tests.authenticate_as('og-member-a');
select ok((select public.can_read_community(a) from c), 'member of A reads community A');
select ok((select not public.can_read_community(b) from c), 'member of A does not read community B');
select results_eq($$ select body from public.posts where body like 'og hello%' $$, array['og hello a'], 'member of A sees only posts of A');
select set_eq($$ select display_name from public.person_profiles where display_name like '%A' or display_name like '%B' $$,
  array['Owner A', 'Member A', 'Both in A'], 'member of A reads only names of A');
select is((select count(*)::int from c, public.community_roster(c.a)), 3, 'roster of A = people of A');
select is((select count(*)::int from c, public.community_roster(c.b)), 0, 'no roster of B');
select throws_ok($$ insert into public.posts (channel_id, author_id, body)
  select (select ch.id from public.channels ch where ch.community_id = c.b), auth.uid(), 'x' from c $$, null, null, 'no posting in B');

select tests.authenticate_as('og-both');
select set_eq($$ select display_name from public.person_profiles where profile_id = auth.uid() $$,
  array['Both in A', 'Both in B'], 'one login, one profile per organization');
update public.person_profiles set display_name = 'Renamed A' where profile_id = auth.uid() and organization_id = (select a from t);
select is((select display_name from public.person_profiles, t where profile_id = auth.uid() and organization_id = t.b), 'Both in B', 'a rename stays in its organization');

select tests.authenticate_as('og-none');
select ok((select not public.can_read_community(a) from c), 'a login alone opens no community');
select is((select count(*)::int from public.person_profiles, t where organization_id in (t.a, t.b)), 0, 'and no names');
select lives_ok($$ insert into public.person_profiles (organization_id, profile_id, display_name) select a, auth.uid(), 'New' from t $$, 'joins A');
select ok((select public.can_read_community(a) from c), 'then reads A');
select ok((select not public.can_read_community(b) from c), 'still not B');

-- Moderators.
select tests.authenticate_as('og-owner-a');
select ok((select public.can_moderate_posts(a) from c), 'owner in A moderates community A');
select ok((select not public.can_moderate_posts(b) from c), 'not community B');
reset role;
select ok((select not public.can_moderate_channel_of((select id from public.channels where community_id = c.b), tests.get_supabase_uid('og-owner-a')) from c), 'no groups of B');
select tests.authenticate_as('og-member-b');
select ok((select tests.get_supabase_uid('og-owner-a') not in (select public.channel_moderator_ids(ch.id)) from public.channels ch, c where ch.community_id = c.b),
  'reports in B do not reach A');

-- Groups and clubs land in their own community.
reset role;
select throws_ok($$ insert into public.access_groups (community_id, title, space_id) select c.b, 'Wrong', t.sa from c, t $$,
  '23514', null, 'no group of a space of A in community B');
insert into public.access_groups (community_id, title, space_id) select c.a, 'Space A people', t.sa from c, t;
insert into public.products (id, space_id, kind, slug, title, status) select club, sa, 'club', 'og-club', 'OG Club', 'published' from t;
select is((select community_id from public.access_groups, t where club_id = t.club), (select a from c), 'club group in community A');

-- Moving a space.
insert into public.space_profiles (space_id, profile_id) select sa, tests.get_supabase_uid('og-member-a') from t;
select tests.authenticate_as('og-owner-a');
select throws_ok($$ update public.spaces set organization_id = (select b from t) where id = (select sa from t) $$,
  '42501', null, 'an admin cannot move their space');
update public.spaces set name = 'Space A2' where id = (select sa from t);
select is((select name from public.spaces, t where id = t.sa), 'Space A2', 'but renames it');
select tests.authenticate_as('og-root');
select throws_ok($$ update public.spaces set organization_id = (select b from t) where id = (select a from t) $$,
  '23514', null, 'an organization never moves into another');
select throws_ok($$ update public.spaces set organization_id = id where id = (select sa from t) $$,
  '23514', null, 'a space never turns into an organization');
select lives_ok($$ update public.spaces set organization_id = (select b from t) where id = (select sa from t) $$, 'platform owner connects a space');
reset role;
select is((select count(*)::int from public.person_profiles, t where organization_id = t.b and display_name = 'Member A'), 1, 'its people get a profile there');
select is((select organization_id from public.space_profiles, t where space_id = t.sa and profile_id = tests.get_supabase_uid('og-member-a')), (select b from t), 'and use it in the space');
select is((select count(*)::int from public.person_profiles, t where organization_id = t.a and display_name = 'Member A'), 1, 'they stay in the old organization');
select is((select count(*)::int from public.access_groups, t, c where space_id = t.sa and club_id is null and community_id = c.a), 1, 'old group stays where written');
select lives_ok($$ update public.access_groups set title = 'Renamed' where space_id = (select sa from t) and club_id is null $$, 'and can still be renamed');
select is((select count(*)::int from public.access_groups, t, c where club_id = t.club and community_id = c.b), 1, 'its club has a group in the new community');

-- Disconnect: a new organization of its own.
select tests.authenticate_as('og-root');
select lives_ok($$ select public.create_organization('og-c', 'Org C', (select sa from t)) $$, 'platform owner disconnects a space');
reset role;
select is((select o.slug from public.spaces s join public.spaces o on o.id = s.organization_id, t where s.id = t.sa), 'og-c', 'it has its own organization');
select is((select count(*)::int from public.posts p join public.channels ch on ch.id = p.channel_id
  where ch.community_id = public.organization_community((select id from public.spaces where slug = 'og-c'))), 0, 'with an empty community');

select * from finish(true);
rollback;
