-- An organization's own mailbox (G49): its admins set it, no other organization sees it, password never readable.
begin;
select no_plan();

do $$
begin
  perform tests.create_supabase_user('em-root', 'em-root@sqltest.dev');
  perform tests.create_supabase_user('em-ann', 'em-ann@sqltest.dev');
  perform tests.create_supabase_user('em-cat', 'em-cat@sqltest.dev');
  perform tests.create_supabase_user('em-helper', 'em-helper@sqltest.dev');
  update public.profiles set is_platform_admin = true where id = tests.get_supabase_uid('em-root');
end $$;
select tests.authenticate_as('em-root');
select public.create_organization('em-o', 'Org O');
select public.create_organization('em-p', 'Org P');
reset role;
create temp table t as select
  (select id from public.spaces where slug = 'em-o') as o, (select id from public.spaces where slug = 'em-p') as p,
  '61061061-6106-4106-8106-61061061000a'::uuid as sa, '61061061-6106-4106-8106-61061061000c'::uuid as sc;
grant select on t to public;
insert into public.spaces (id, slug, name, status, organization_id)
  select sa, 'em-a', 'Space A', 'draft', o from t union all select sc, 'em-c', 'Space C', 'live', p from t;
insert into public.space_domains (host, space_id) select 'em-a.vercel.app', sa from t;
insert into public.person_profiles (organization_id, profile_id, display_name)
  select o, tests.get_supabase_uid('em-ann'), 'Ann' from t union all select o, tests.get_supabase_uid('em-helper'), 'Helper' from t union all
  select p, tests.get_supabase_uid('em-cat'), 'Cat' from t;
insert into public.space_members (space_id, profile_id, role)
  select sa, tests.get_supabase_uid('em-ann'), 'owner' from t union all select sc, tests.get_supabase_uid('em-cat'), 'owner' from t union all
  select sa, tests.get_supabase_uid('em-helper'), 'assistant' from t;

select tests.authenticate_as('em-ann');
select throws_ok($$ update public.spaces set status = 'live' where id = (select sa from t) $$, '23514', 'the organization has no mailbox yet', 'no opening without a mailbox');
select throws_ok($$ select public.save_organization_mail((select o from t), 'smtp.gmail.com', 465, 'o@example.com', null) $$, '23514', 'a mailbox needs its password', 'first save needs the password');
select throws_ok($$ select public.save_organization_mail((select o from t), '127.0.0.1', 465, 'o@example.com', 'pw') $$, '23514', null, 'no number address');
select throws_ok($$ select public.save_organization_mail((select o from t), 'localhost', 465, 'o@example.com', 'pw') $$, '23514', null, 'no local name');
select throws_ok($$ select public.save_organization_mail((select o from t), 'smtp.gmail.com', 25, 'o@example.com', 'pw') $$, '23514', null, 'mail ports only');
select throws_ok($$ select public.save_organization_mail((select sa from t), 'smtp.gmail.com', 465, 'o@example.com', 'pw') $$, '23514', 'not an organization', 'a space has none of its own');
select lives_ok($$ select public.save_organization_mail((select o from t), 'smtp.gmail.com', 465, 'o@example.com', 'first-pw') $$, 'an admin connects the mailbox');
select is((select address from public.organization_mail), 'o@example.com', 'and reads it, without the password');
select throws_ok($$ select public.organization_mail_secret((select o from t)) $$, '42501', null, 'the password is not for people');
select throws_ok($$ update public.organization_mail set address = 'x@example.com' $$, '42501', null, 'no direct write');
select lives_ok($$ update public.spaces set status = 'live' where id = (select sa from t) $$, 'now the space opens');
select results_eq($$ select action, label, actor_name from public.change_log where what = 'organization_mail' $$, $$ values ('added', 'o@example.com', 'Ann') $$, 'history: who connected it');

select tests.authenticate_as('em-cat');
select is_empty($$ select 1 from public.organization_mail $$, 'another organization sees nothing');
select throws_ok($$ select public.save_organization_mail((select o from t), 'smtp.gmail.com', 465, 'cat@example.com', 'pw') $$, '42501', null, 'and changes nothing');
select tests.authenticate_as('em-helper');
select is_empty($$ select 1 from public.organization_mail $$, 'a helper sees nothing');
select throws_ok($$ select public.save_organization_mail((select o from t), 'smtp.gmail.com', 465, 'h@example.com', 'pw') $$, '42501', null, 'and changes nothing');
select tests.clear_authentication();
select is_empty($$ select 1 from public.organization_mail $$, 'visitors see nothing');

select tests.authenticate_as('em-ann');
select throws_ok($$ select public.save_organization_mail((select o from t), 'mail.example.com', 465, 'o@example.com', null) $$, '23514', 'a mailbox needs its password', 'the kept password never goes to another server');
select lives_ok($$ select public.save_organization_mail((select o from t), 'smtp.gmail.com', 587, 'o@example.com', null) $$, 'other port, same password');
reset role;
select is(public.organization_mail_secret((select o from t)), 'first-pw', 'password kept');
select tests.authenticate_as('em-ann');
select lives_ok($$ select public.save_organization_mail((select o from t), 'mail.example.com', 587, 'new@example.com', 'second-pw') $$, 'new password');
reset role;
select is(public.organization_mail_secret((select o from t)), 'second-pw', 'password replaced');
select is((select count(*)::int from vault.secrets where name = 'mail:' || (select o from t)), 1, 'one secret');
delete from public.organization_mail where organization_id = (select o from t);
select is_empty($$ select 1 from vault.secrets where name = 'mail:' || (select o from t) $$, 'password goes with the row');

select * from finish(true);
rollback;
