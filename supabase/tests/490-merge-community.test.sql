-- G31 step 2: merge_community_into_hub moves a space community into the Discover hub, under the
-- space's group, then deletes the old community product.
begin;
select plan(14);
select tests.one_organization();

create temp table ids as select
  (select p.id from public.products p join public.spaces s on s.id = p.space_id
    where s.slug = 'discover' and p.kind = 'community') as hub;

do $$
declare hub uuid := (select hub from ids);
  c uuid := '49049049-4904-4904-8904-490490490491';
  g uuid;
  a uuid; b uuid;
begin
  perform tests.create_supabase_user('mc-a', 'mc-a@sqltest.dev');
  perform tests.create_supabase_user('mc-b', 'mc-b@sqltest.dev');
  a := least(tests.get_supabase_uid('mc-a'), tests.get_supabase_uid('mc-b'));
  b := greatest(tests.get_supabase_uid('mc-a'), tests.get_supabase_uid('mc-b'));
  insert into public.spaces (id, slug, name) values ('49049049-4904-4904-8904-490490490490', 'mc-space', 'MC Space');
  insert into public.products (id, space_id, kind, slug, title, status) values
    (c, '49049049-4904-4904-8904-490490490490', 'community', 'mc-c', 'MC C', 'published'),
    ('49049049-4904-4904-8904-490490490492', '49049049-4904-4904-8904-490490490490', 'program', 'mc-p', 'MC P', 'published');
  insert into public.grants (product_id, profile_id, source) values
    ('49049049-4904-4904-8904-490490490492', a, 'manual'), (c, b, 'manual');
  g := public.default_group(c);
  insert into public.channels (id, community_id, access_group_id, title, kind)
    values ('49049049-4904-4904-8904-490490490493', c, g, 'Porch', 'chat');
  insert into public.meetups (id, community_id, access_group_id, title, location, starts_at, ends_at)
    values ('49049049-4904-4904-8904-490490490494', c, g, 'Jam', 'https://zoom.example/j/1', now(), now() + interval '1 hour');
  insert into public.challenges (id, community_id, access_group_id, title, starts_at, ends_at)
    values ('49049049-4904-4904-8904-490490490495', c, g, 'Tunes', now(), now() + interval '1 day');
  -- Same pair already talks in the hub: the old thread's lines join the hub thread.
  insert into public.dm_threads (id, community_id, a_id, b_id) values
    ('49049049-4904-4904-8904-490490490496', c, a, b),
    ('49049049-4904-4904-8904-490490490497', hub, a, b);
  insert into public.messages (thread_id, author_id, body, attachment_path, attachment_name, attachment_type, attachment_size)
    values ('49049049-4904-4904-8904-490490490496', a, 'old line',
      '49049049-4904-4904-8904-490490490490/' || c || '/dm/49049049-4904-4904-8904-490490490496/f.png', 'f.png', 'image/png', 1);
  insert into public.blocks (community_id, blocker_id, blocked_id) values (c, a, b), (hub, a, b);
  insert into public.points_ledger (community_id, profile_id, reason, source_key, points)
    values (c, a, 'comment', 'mc-1', 5);
end $$;

select lives_ok($$ select public.merge_community_into_hub('49049049-4904-4904-8904-490490490491') $$, 'merges');

select ok(not exists (select 1 from public.products where id = '49049049-4904-4904-8904-490490490491'), 'old community gone');
select is((select a.space_id from public.access_groups a where a.community_id = (select hub from ids)
  and a.title = 'MC Space'), '49049049-4904-4904-8904-490490490490'::uuid, 'space group made, named after the space');
select is((select c.community_id from public.channels c where c.id = '49049049-4904-4904-8904-490490490493'),
  (select hub from ids), 'channel in the hub');
select is((select a.space_id from public.channels c join public.access_groups a on a.id = c.access_group_id
  where c.id = '49049049-4904-4904-8904-490490490493'), '49049049-4904-4904-8904-490490490490'::uuid, 'channel in the space group');
select is((select m.community_id from public.meetups m where m.id = '49049049-4904-4904-8904-490490490494'),
  (select hub from ids), 'meetup in the hub');
select is((select m.community_id from public.challenges m where m.id = '49049049-4904-4904-8904-490490490495'),
  (select hub from ids), 'challenge in the hub');
select ok(not exists (select 1 from public.dm_threads where id = '49049049-4904-4904-8904-490490490496'), 'duplicate thread gone');
select is((select m.thread_id from public.messages m where m.body = 'old line'),
  '49049049-4904-4904-8904-490490490497'::uuid, 'its lines join the hub thread');
select lives_ok($$ update public.messages set body = 'edited' where body = 'old line' $$, 'moved line still editable');
select is((select count(*)::int from public.blocks where blocker_id = least(tests.get_supabase_uid('mc-a'), tests.get_supabase_uid('mc-b'))),
  1, 'block kept once');
select is((select community_id from public.points_ledger where source_key = 'mc-1'), (select hub from ids), 'points in the hub');
select ok(not exists (select 1 from public.grants g where g.product_id = '49049049-4904-4904-8904-490490490491'), 'community grants gone');
select throws_ok($$ select public.merge_community_into_hub((select hub from ids)) $$, '22023', null, 'refuses the hub itself');

select * from finish(true);
rollback;
