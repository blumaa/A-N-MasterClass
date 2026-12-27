-- Hub moderation (G29): owners of any space moderate the Discover Kinbaku community. Other members
-- and owners in other spaces' communities do not. Super admins act as owner everywhere already.
begin;
select plan(10);
select tests.one_organization();

do $$
begin
  perform tests.create_supabase_user('hm-owner', 'hm-owner@sqltest.dev');
  perform tests.create_supabase_user('hm-admin', 'hm-admin@sqltest.dev');
  perform tests.create_supabase_user('hm-member', 'hm-member@sqltest.dev');
  insert into public.person_profiles (profile_id, display_name) select tests.get_supabase_uid(n), n from unnest(array['hm-owner', 'hm-admin', 'hm-member']) n;
  insert into public.spaces (id, slug, name) values ('46046046-4604-4604-8604-460460460460', 'hm-space', 'HM');
  insert into public.space_members (space_id, profile_id, role) values
    ('46046046-4604-4604-8604-460460460460', tests.get_supabase_uid('hm-owner'), 'owner'),
    ('46046046-4604-4604-8604-460460460460', tests.get_supabase_uid('hm-admin'), 'admin');
  insert into public.products (id, space_id, kind, slug, title, status) values
    ('46046046-4604-4604-8604-460460460461', '46046046-4604-4604-8604-460460460460', 'community', 'hm-c', 'HM C', 'published');
end $$;

create temp table hub as
  select p.id as community, (select c.id from public.channels c where c.community_id = p.id order by c.position limit 1) as channel
  from public.products p join public.spaces s on s.id = p.space_id where s.slug = 'discover' and p.kind = 'community';
grant select on hub to public;

reset role;
insert into public.posts (id, channel_id, author_id, body)
  select '46046046-4604-4604-8604-460460460462', channel, tests.get_supabase_uid('hm-member'), 'hello' from hub;

select tests.authenticate_as('hm-owner');
select ok(public.can_moderate_posts((select community from hub)), 'space owner moderates hub posts');
select ok(public.can_moderate_comments((select community from hub)), 'space owner moderates hub comments');
select ok(public.can_moderate_channel((select channel from hub)), 'space owner moderates hub channels');
update public.posts set pinned = true where id = '46046046-4604-4604-8604-460460460462';
reset role;
select ok((select pinned from public.posts where id = '46046046-4604-4604-8604-460460460462'), 'space owner pins a hub post');

select tests.authenticate_as('hm-admin');
select ok(not public.can_moderate_posts((select community from hub)), 'space admin (not owner) does not moderate the hub');

select tests.authenticate_as('hm-member');
select ok(not public.can_moderate_posts((select community from hub)), 'plain member does not moderate the hub');
select ok(not public.can_moderate_channel((select channel from hub)), 'plain member does not moderate hub channels');

reset role;
select ok(public.can_moderate_channel_of((select channel from hub), tests.get_supabase_uid('hm-owner')),
  'can_moderate_channel_of agrees (report receivers)');
select tests.authenticate_as('hm-member');
select ok(tests.get_supabase_uid('hm-owner') in (select public.channel_moderator_ids((select channel from hub))),
  'hub owners receive hub reports');
select tests.authenticate_as('hm-owner');
select ok(public.can_moderate_posts('46046046-4604-4604-8604-460460460461'), 'owner still moderates own space community');
reset role;

select * from finish(true);
rollback;
