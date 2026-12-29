-- Everyone in an organization reads the names of its people (G45). Nobody else does.
begin;
select plan(3);
select tests.one_organization();

do $$
begin
  perform tests.create_supabase_user('hn-writer', 'hn-writer@sqltest.dev');
  perform tests.create_supabase_user('hn-local', 'hn-local@sqltest.dev');
  perform tests.create_supabase_user('hn-reader', 'hn-reader@sqltest.dev');
  insert into public.person_profiles (profile_id, display_name) values
    (tests.get_supabase_uid('hn-writer'), 'Writer'), (tests.get_supabase_uid('hn-reader'), 'Reader');
end $$;

create temp view seen as select pp.display_name from public.person_profiles pp;
alter view seen set (security_invoker = true);
grant select on seen to authenticated, anon;

select tests.authenticate_as('hn-reader');
select is((select count(*)::int from seen where display_name = 'Writer'), 1, 'a member reads names of the organization');
select tests.authenticate_as('hn-local');
select is((select count(*)::int from seen where display_name in ('Writer', 'Reader')), 0, 'a login without a profile there reads none');
select tests.clear_authentication();
select is((select count(*)::int from seen where display_name in ('Writer', 'Reader')), 0, 'guests read no names');

select * from finish(true);
rollback;
