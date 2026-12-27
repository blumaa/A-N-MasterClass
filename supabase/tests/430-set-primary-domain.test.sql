-- set_primary_domain: swaps the primary domain of the host's space in one call; RLS limits it to
-- super admins (others change nothing, get false); unknown host = false.
begin;
select plan(6);
select tests.one_organization();

do $$
begin
  perform tests.create_supabase_user('pd-admin', 'pd-admin@sqltest.dev');
  perform tests.create_supabase_user('pd-other', 'pd-other@sqltest.dev');
  update public.profiles set is_platform_admin = true where id = tests.get_supabase_uid('pd-admin');
  insert into public.spaces (id, slug, name) values ('43434343-4343-4343-8343-434343434343', 'pd-space', 'PD');
  insert into public.space_domains (host, space_id, is_primary) values
    ('a.pd.test', '43434343-4343-4343-8343-434343434343', true),
    ('b.pd.test', '43434343-4343-4343-8343-434343434343', false);
end $$;

select tests.authenticate_as('pd-other');
select is(public.set_primary_domain('b.pd.test'), false, 'not a super admin: false');
reset role;
select is((select host from public.space_domains where space_id = '43434343-4343-4343-8343-434343434343' and is_primary),
  'a.pd.test', 'not a super admin: nothing changed');
select tests.authenticate_as('pd-other');

select tests.authenticate_as('pd-admin');
select is(public.set_primary_domain('nope.pd.test'), false, 'unknown host: false');
select is(public.set_primary_domain('B.PD.TEST'), true, 'swaps, case-insensitive');
select is((select host from public.space_domains where space_id = '43434343-4343-4343-8343-434343434343' and is_primary),
  'b.pd.test', 'new primary');
select is((select count(*)::int from public.space_domains where space_id = '43434343-4343-4343-8343-434343434343' and is_primary),
  1, 'one primary');

select * from finish(true);
rollback;
