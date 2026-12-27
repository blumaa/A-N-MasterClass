-- G31: one community (Discover hub). Each space gets one access group inside it (access_groups.space_id).
-- Members of a space group: active grant in that space, or staff of that space.
-- Its channels: that space's staff moderate; owners of other spaces do not.
begin;
select plan(11);
select tests.one_organization();

do $$
declare hub uuid := (select p.id from public.products p join public.spaces s on s.id = p.space_id
  where s.slug = 'discover' and p.kind = 'community');
begin
  perform tests.create_supabase_user('sg-buyer', 'sg-buyer@sqltest.dev');
  perform tests.create_supabase_user('sg-none', 'sg-none@sqltest.dev');
  perform tests.create_supabase_user('sg-staff', 'sg-staff@sqltest.dev');
  perform tests.create_supabase_user('sg-other', 'sg-other@sqltest.dev');
  insert into public.person_profiles (profile_id, display_name) select tests.get_supabase_uid(n), n from unnest(array['sg-buyer', 'sg-none', 'sg-staff', 'sg-other']) n;
  insert into public.spaces (id, slug, name) values
    ('48048048-4804-4804-8804-480480480480', 'sg-space', 'SG'),
    ('48048048-4804-4804-8804-480480480489', 'sg-other', 'SG Other');
  insert into public.space_members (space_id, profile_id, role) values
    ('48048048-4804-4804-8804-480480480480', tests.get_supabase_uid('sg-staff'), 'assistant'),
    ('48048048-4804-4804-8804-480480480489', tests.get_supabase_uid('sg-other'), 'owner');
  insert into public.products (id, space_id, kind, slug, title, status) values
    ('48048048-4804-4804-8804-480480480481', '48048048-4804-4804-8804-480480480480', 'program', 'sg-p', 'SG P', 'published');
  insert into public.grants (product_id, profile_id, source)
    values ('48048048-4804-4804-8804-480480480481', tests.get_supabase_uid('sg-buyer'), 'manual');
  insert into public.access_groups (id, community_id, title, space_id)
    values ('48048048-4804-4804-8804-480480480482', hub, 'SG', '48048048-4804-4804-8804-480480480480');
  insert into public.channels (id, community_id, access_group_id, title)
    values ('48048048-4804-4804-8804-480480480483', hub, '48048048-4804-4804-8804-480480480482', 'SG Porch');
end $$;

select ok('48048048-4804-4804-8804-480480480482' in (select public.member_groups_of((select p.id from public.products p join public.spaces s on s.id = p.space_id where s.slug = 'discover' and p.kind = 'community'),
  tests.get_supabase_uid('sg-buyer'))), 'buyer is in the space group');

select tests.authenticate_as('sg-buyer');
select ok(public.can_read_channel('48048048-4804-4804-8804-480480480483'), 'buyer reads the space channel');

select tests.authenticate_as('sg-none');
select ok(not public.can_read_channel('48048048-4804-4804-8804-480480480483'), 'no grant: channel hidden');

select tests.authenticate_as('sg-staff');
select ok(public.can_read_channel('48048048-4804-4804-8804-480480480483'), 'space staff read the channel');
reset role;
select ok(public.can_moderate_channel_of('48048048-4804-4804-8804-480480480483', tests.get_supabase_uid('sg-staff')),
  'space staff moderate the channel');
select ok(not public.can_moderate_channel_of('48048048-4804-4804-8804-480480480483', tests.get_supabase_uid('sg-other')),
  'owner of another space does not');

update public.grants set status = 'revoked' where product_id = '48048048-4804-4804-8804-480480480481';
select tests.authenticate_as('sg-buyer');
select ok(not public.can_read_channel('48048048-4804-4804-8804-480480480483'), 'revoked: channel closes');
select ok(public.can_read_community((select p.id from public.products p join public.spaces s on s.id = p.space_id where s.slug = 'discover' and p.kind = 'community')), 'revoked: still reads the hub');

reset role;
select throws_ok($$ insert into public.access_groups (community_id, title, space_id)
  values ((select p.id from public.products p join public.spaces s on s.id = p.space_id where s.slug = 'discover' and p.kind = 'community'), 'SG 2', '48048048-4804-4804-8804-480480480480') $$,
  '23505', null, 'one group per space');
select throws_ok($$ update public.access_groups set space_id = '48048048-4804-4804-8804-480480480489'
  where is_default and community_id = (select p.id from public.products p join public.spaces s on s.id = p.space_id where s.slug = 'discover' and p.kind = 'community') $$,
  '23514', null, 'default group has no space');
insert into public.products (id, space_id, kind, slug, title, status) values
  ('48048048-4804-4804-8804-480480480484', '48048048-4804-4804-8804-480480480489', 'community', 'sg-c', 'SG C', 'published');
select throws_ok($$ insert into public.access_groups (community_id, title, space_id)
  values ('48048048-4804-4804-8804-480480480484', 'SG 4', '48048048-4804-4804-8804-480480480480') $$,
  '23514', null, 'space group only in the hub');

select * from finish(true);
rollback;
