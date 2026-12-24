-- Discover is open to every signed-in person (G29): they read the names there. Other spaces stay closed.
begin;
select plan(4);

do $$
begin
  perform tests.create_supabase_user('hn-writer', 'hn-writer@sqltest.dev');
  perform tests.create_supabase_user('hn-reader', 'hn-reader@sqltest.dev');
  insert into public.spaces (id, slug, name) values ('52052052-5205-4205-8205-520520520520', 'hn-space', 'HN');
  insert into public.space_profiles (space_id, profile_id, display_name) values
    ((select id from public.spaces where slug = 'discover'), tests.get_supabase_uid('hn-writer'), 'Writer'),
    ('52052052-5205-4205-8205-520520520520', tests.get_supabase_uid('hn-writer'), 'Writer in HN');
end $$;

create temp view seen as select sp.display_name from public.space_profiles sp;
alter view seen set (security_invoker = true);
grant select on seen to authenticated, anon;

select tests.authenticate_as('hn-reader');
select is((select count(*)::int from seen where display_name = 'Writer'), 1, 'signed-in person reads a Discover name');
select is((select count(*)::int from seen where display_name = 'Writer in HN'), 0, 'not a name of a space they are not in');
select tests.authenticate_as('hn-writer');
select is((select count(*)::int from seen where display_name = 'Writer in HN'), 1, 'own row is always readable');
select tests.clear_authentication();
select is((select count(*)::int from seen where display_name in ('Writer', 'Writer in HN')), 0, 'guests read no names');

select * from finish(true);
rollback;
