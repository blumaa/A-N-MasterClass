-- Platform claim links: space_id null = one-time sign-in on the platform host (new platform admin).
-- Only consume_platform_claim_token uses them; a space link never works there, and the reverse.
begin;
select plan(5);
select tests.one_organization();

do $$
begin
  perform tests.create_supabase_user('pc-new', 'pc-new@sqltest.dev');
  insert into public.spaces (id, slug, name) values ('41414141-4141-4141-8141-414141414141', 'pc-space', 'PC');
  insert into public.claim_tokens (token_hash, space_id, profile_id, expires_at) values
    (repeat('c', 64), null, tests.get_supabase_uid('pc-new'), now() + interval '1 day'),
    (repeat('d', 64), '41414141-4141-4141-8141-414141414141', tests.get_supabase_uid('pc-new'), now() + interval '1 day'),
    (repeat('e', 64), null, tests.get_supabase_uid('pc-new'), now() - interval '1 second');
end $$;

select tests.authenticate_as('pc-new');
select throws_ok($$ select public.consume_platform_claim_token(repeat('c', 64)) $$, '42501', null,
  'authenticated cannot consume');
select tests.authenticate_as_service_role();
select is((select count(*)::int from public.consume_claim_token('41414141-4141-4141-8141-414141414141', repeat('c', 64))), 0,
  'platform link does not work on a space');
select is((select count(*)::int from public.consume_platform_claim_token(repeat('d', 64))), 0,
  'space link does not work on the platform');
select is((select count(*)::int from public.consume_platform_claim_token(repeat('e', 64))), 0, 'expired link refused');
select is((select count(*)::int from public.consume_platform_claim_token(repeat('c', 64)))
  + (select count(*)::int from public.consume_platform_claim_token(repeat('c', 64))), 1, 'platform link works once');

select * from finish(true);
rollback;
