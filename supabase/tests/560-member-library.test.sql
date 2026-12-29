-- Member library (G39): off by default, marked resources only, people of the space only.
begin;
select plan(13);
select tests.one_organization();

do $$
declare
  sp uuid := '56000000-0000-4000-8000-000000000001';
  prog uuid := '56a00000-0000-4000-8000-000000000001';
  club uuid := '56a00000-0000-4000-8000-000000000002';
begin
  perform tests.create_supabase_user('ml_owner');
  perform tests.create_supabase_user('ml_editor');
  perform tests.create_supabase_user('ml_support');
  perform tests.create_supabase_user('ml_student');
  perform tests.create_supabase_user('ml_clubber');
  perform tests.create_supabase_user('ml_stranger');
  insert into public.spaces (id, slug, name, status) values (sp, 'ml-a', 'A', 'live');
  insert into public.space_members values
    (sp, tests.get_supabase_uid('ml_owner'), 'owner', now()),
    (sp, tests.get_supabase_uid('ml_editor'), 'assistant', now()),
    (sp, tests.get_supabase_uid('ml_support'), 'support', now());
  insert into public.products (id, space_id, kind, slug, title, status) values
    (prog, sp, 'program', 'one', 'One', 'published'), (club, sp, 'club', 'books', 'Books', 'published');
  insert into public.grants (product_id, profile_id, source) values (prog, tests.get_supabase_uid('ml_student'), 'manual');
  insert into public.club_members (club_id, profile_id) values (club, tests.get_supabase_uid('ml_clubber'));
  insert into public.resources (space_id, kind, title, in_library) values (sp, 'text', 'Shown', true), (sp, 'text', 'Hidden', false);
end $$;

select tests.authenticate_as('ml_student');
select is_empty($$ select 1 from public.resources $$, 'library off: nothing for members');
select tests.authenticate_as('ml_editor');
update public.spaces set library_on = true where id = '56000000-0000-4000-8000-000000000001';
select is((select library_on from public.spaces where id = '56000000-0000-4000-8000-000000000001'), false, 'assistant cannot switch it');
select tests.authenticate_as('ml_owner');
update public.spaces set library_on = true where id = '56000000-0000-4000-8000-000000000001';
select is((select library_on from public.spaces where id = '56000000-0000-4000-8000-000000000001'), true, 'owner switches it on');

select tests.authenticate_as('ml_student');
select results_eq($$ select title from public.resources $$, $$ values ('Shown'::text) $$, 'buyer reads marked only');
select tests.authenticate_as('ml_clubber');
select results_eq($$ select title from public.resources $$, $$ values ('Shown'::text) $$, 'club member reads marked only');
select tests.authenticate_as('ml_support');
select results_eq($$ select title from public.resources $$, $$ values ('Shown'::text) $$, 'team without editing reads marked only');
select tests.authenticate_as('ml_stranger');
select is_empty($$ select 1 from public.resources $$, 'signed in, not in the space: nothing');
reset role;
set local role anon;
select is_empty($$ select 1 from public.resources $$, 'visitor: nothing');
reset role;

update public.products set status = 'draft' where id = '56a00000-0000-4000-8000-000000000002';
select tests.authenticate_as('ml_clubber');
select is_empty($$ select 1 from public.resources $$, 'draft club does not count');
reset role;
update public.grants set status = 'revoked' where product_id = '56a00000-0000-4000-8000-000000000001';
select tests.authenticate_as('ml_student');
select is_empty($$ select 1 from public.resources $$, 'ended grant: closed again');
reset role;
update public.grants set status = 'active' where product_id = '56a00000-0000-4000-8000-000000000001';
update public.spaces set status = 'archived' where id = '56000000-0000-4000-8000-000000000001';
select tests.authenticate_as('ml_student');
select isnt_empty($$ select 1 from public.resources $$, 'hidden space: a buyer keeps it');
select tests.authenticate_as('ml_stranger');
select is_empty($$ select 1 from public.resources $$, 'hidden space: closed to others');

select tests.authenticate_as('ml_editor');
select public.copy_content('resources', (select id from public.resources where title = 'Shown'));
select is((select in_library from public.resources where title = 'Copy of Shown'), false, 'a copy starts unmarked');

select * from finish(true);
rollback;
