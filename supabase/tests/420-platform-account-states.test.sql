-- platform_account_states: super admins only; last sign-in from auth.users; newest unused link
-- expiry per scope (null = platform, else that space).
begin;
select plan(5);
select tests.one_organization();

do $$
begin
  perform tests.create_supabase_user('as-admin', 'as-admin@sqltest.dev');
  perform tests.create_supabase_user('as-new', 'as-new@sqltest.dev');
  update public.profiles set is_platform_admin = true where id = tests.get_supabase_uid('as-admin');
  update auth.users set last_sign_in_at = '2026-12-01 10:00+00' where id = tests.get_supabase_uid('as-admin');
  insert into public.spaces (id, slug, name) values ('42424242-4242-4242-8242-424242424242', 'as-space', 'AS');
  insert into public.claim_tokens (token_hash, space_id, profile_id, expires_at, used_at) values
    (repeat('a', 64), null, tests.get_supabase_uid('as-new'), '2026-12-20 00:00+00', null),
    (repeat('b', 64), null, tests.get_supabase_uid('as-new'), '2026-12-25 00:00+00', now()),
    (repeat('f', 64), '42424242-4242-4242-8242-424242424242', tests.get_supabase_uid('as-new'), '2026-12-22 00:00+00', null);
end $$;

create temp table ids (name text, id uuid) on commit drop;
insert into ids select n, tests.get_supabase_uid(n) from unnest(array['as-admin', 'as-new']) n;
grant select on ids to authenticated;

select tests.authenticate_as('as-new');
select throws_ok($$ select * from public.platform_account_states(array[(select id from ids where name = 'as-new')], null) $$,
  '42501', null, 'not a super admin: refused');

select tests.authenticate_as('as-admin');
select is((select last_sign_in_at from public.platform_account_states(array[(select id from ids where name = 'as-admin')], null)),
  '2026-12-01 10:00+00'::timestamptz, 'last sign-in from auth.users');
select is((select last_sign_in_at from public.platform_account_states(array[(select id from ids where name = 'as-new')], null)),
  null::timestamptz, 'never signed in');
select is((select link_expires_at from public.platform_account_states(array[(select id from ids where name = 'as-new')], null)),
  '2026-12-20 00:00+00'::timestamptz, 'newest unused platform link (used one ignored)');
select is((select link_expires_at from public.platform_account_states(array[(select id from ids where name = 'as-new')],
  '42424242-4242-4242-8242-424242424242')), '2026-12-22 00:00+00'::timestamptz, 'space scope: that space''s link');

select * from finish(true);
rollback;
