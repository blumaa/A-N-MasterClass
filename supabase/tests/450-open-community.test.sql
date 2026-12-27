-- Community membership (G29): any active grant in a space joins its community; the hub
-- community ('discover') is open to everyone with a profile there; one community per space.
begin;
select plan(12);
select tests.one_organization();

do $$
begin
  perform tests.create_supabase_user('oc-buyer', 'oc-buyer@sqltest.dev');
  perform tests.create_supabase_user('oc-none', 'oc-none@sqltest.dev');
  perform tests.create_supabase_user('oc-login', 'oc-login@sqltest.dev');
  insert into public.person_profiles (profile_id, display_name) select tests.get_supabase_uid(n), n from unnest(array['oc-buyer', 'oc-none']) n;
  insert into public.spaces (id, slug, name) values ('45045045-4504-4504-8504-450450450450', 'oc-space', 'OC');
  insert into public.products (id, space_id, kind, slug, title, status) values
    ('45045045-4504-4504-8504-450450450451', '45045045-4504-4504-8504-450450450450', 'community', 'oc-c', 'OC C', 'published'),
    ('45045045-4504-4504-8504-450450450452', '45045045-4504-4504-8504-450450450450', 'program', 'oc-p', 'OC P', 'published');
  insert into public.grants (product_id, profile_id, source)
    values ('45045045-4504-4504-8504-450450450452', tests.get_supabase_uid('oc-buyer'), 'manual');
end $$;

select tests.authenticate_as('oc-buyer');
select ok(public.can_read_community('45045045-4504-4504-8504-450450450451'), 'program buyer reads the space community');
select is(array(select public.member_groups('45045045-4504-4504-8504-450450450451')),
  array[public.default_group('45045045-4504-4504-8504-450450450451')], 'in the default group');
select ok((select count(*) from public.community_roster('45045045-4504-4504-8504-450450450451')
  where profile_id = tests.get_supabase_uid('oc-buyer')) = 1, 'on the roster');

select tests.authenticate_as('oc-none');
select ok(not public.can_read_community('45045045-4504-4504-8504-450450450451'), 'no grant: no space community');
select ok(not public.is_community_member('45045045-4504-4504-8504-450450450451', tests.get_supabase_uid('oc-none')), 'no grant: not a member');
select ok(public.can_read_community((select p.id from public.products p join public.spaces s on s.id = p.space_id
  where s.slug = 'discover' and p.kind = 'community')), 'a free member reads the hub community');
select ok(exists (select 1 from public.channels c join public.products p on p.id = c.community_id
  join public.spaces s on s.id = p.space_id where s.slug = 'discover'), 'hub channels visible');

select tests.authenticate_as('oc-login');
select ok(not public.can_read_community((select p.id from public.products p join public.spaces s on s.id = p.space_id
  where s.slug = 'discover' and p.kind = 'community')), 'a login without a profile there does not');

reset role;
update public.grants set status = 'revoked' where product_id = '45045045-4504-4504-8504-450450450452';
select tests.authenticate_as('oc-buyer');
select ok(not public.can_read_community('45045045-4504-4504-8504-450450450451'), 'revoked: community closes');

reset role;
select throws_ok($$ insert into public.products (space_id, kind, slug, title)
  values ('45045045-4504-4504-8504-450450450450', 'community', 'oc-c2', 'Second') $$,
  '23505', null, 'one community per space');

select tests.clear_authentication();
select ok(not public.can_read_community((select p.id from public.products p join public.spaces s on s.id = p.space_id
  where s.slug = 'discover' and p.kind = 'community')), 'signed out: hub closed');
reset role;
select is((select count(*)::int from public.spaces where slug = 'discover' and status = 'live'), 1, 'hub space is live');

select * from finish(true);
rollback;
