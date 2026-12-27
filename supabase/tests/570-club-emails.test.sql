-- Club emails: own choices only, staff write messages, reminders are claimed once, export and erase.
begin;
select plan(17);
select tests.one_organization();

do $$
declare
  sp uuid := '57000000-0000-4000-8000-000000000001';
  club uuid := '57a00000-0000-4000-8000-000000000001';
  who text;
begin
  foreach who in array array['ce_owner', 'ce_support', 'ce_ana', 'ce_ben', 'ce_other'] loop
    perform tests.create_supabase_user(who);
  end loop;
  insert into public.spaces (id, slug, name, status) values (sp, 'ce-a', 'A', 'live'),
    ('57000000-0000-4000-8000-000000000002', 'ce-b', 'B', 'live');
  insert into public.space_members values
    (sp, tests.get_supabase_uid('ce_owner'), 'owner', now()),
    (sp, tests.get_supabase_uid('ce_support'), 'support', now()),
    ('57000000-0000-4000-8000-000000000002', tests.get_supabase_uid('ce_other'), 'owner', now());
  insert into public.products (id, space_id, kind, slug, title, status) values
    (club, sp, 'club', 'books', 'Books', 'published'),
    ('57a00000-0000-4000-8000-000000000002', sp, 'program', 'prog', 'Prog', 'published');
  insert into public.club_members (club_id, profile_id) values
    (club, tests.get_supabase_uid('ce_ana')), (club, tests.get_supabase_uid('ce_ben'));
  insert into public.meetups (id, community_id, access_group_id, title, location, starts_at, ends_at)
    select '57b00000-0000-4000-8000-000000000001', a.community_id, a.id, 'Chapter 1', 'https://zoom.us/j/1',
      now() + interval '5 hours', now() + interval '6 hours'
    from public.access_groups a where a.club_id = club;
end $$;

select is((select bool_and(email_reminders and email_messages) from public.club_members
  where club_id = '57a00000-0000-4000-8000-000000000001'), true, 'both on by default');

select tests.authenticate_as('ce_ana');
update public.club_members set email_reminders = false where club_id = '57a00000-0000-4000-8000-000000000001';
select throws_ok($$ update public.club_members set joined_at = now() $$, '42501', null, 'only the choices can change');
select throws_ok($$ select 1 from public.club_reminders_sent $$, '42501', null, 'reminder log is closed');
select is_empty($$ select 1 from public.club_emails $$, 'members read no email log');
select throws_ok($$ insert into public.club_emails (club_id, sent_by, subject, body)
  values ('57a00000-0000-4000-8000-000000000001', auth.uid(), 's', 'b') $$, '42501', null, 'members do not write');
reset role;
select results_eq($$ select tests.get_supabase_uid('ce_ana') = profile_id, email_reminders, email_messages from public.club_members
  where club_id = '57a00000-0000-4000-8000-000000000001' order by email_reminders $$,
  $$ values (true, false, true), (false, true, true) $$, 'own row changed, the other not');

select tests.authenticate_as('ce_support');
select throws_ok($$ insert into public.club_emails (club_id, sent_by, subject, body)
  values ('57a00000-0000-4000-8000-000000000001', auth.uid(), 's', 'b') $$, '42501', null, 'support does not write');
select tests.authenticate_as('ce_other');
select throws_ok($$ insert into public.club_emails (club_id, sent_by, subject, body)
  values ('57a00000-0000-4000-8000-000000000001', auth.uid(), 's', 'b') $$, '42501', null, 'other space does not write');

select tests.authenticate_as('ce_owner');
select lives_ok($$ insert into public.club_emails (club_id, sent_by, subject, body)
  values ('57a00000-0000-4000-8000-000000000001', auth.uid(), 'Hello', 'Read chapter 1') $$, 'staff write');
select throws_ok($$ insert into public.club_emails (club_id, sent_by, subject, body)
  values ('57a00000-0000-4000-8000-000000000002', auth.uid(), 's', 'b') $$, '42501', null, 'clubs only');
select throws_ok($$ update public.club_emails set sent = 5 $$, '42501', null, 'counts are not theirs to write');
select is((select subject from public.club_emails), 'Hello', 'staff read the log');
reset role;

-- Claim: the second run gets nothing back.
create temp table claims as select tests.get_supabase_uid('ce_ben') as ben;
insert into public.club_reminders_sent (club_id, profile_id, meetup_id, occurrence)
  select '57a00000-0000-4000-8000-000000000001', ben, '57b00000-0000-4000-8000-000000000001', 0 from claims;
select is_empty($$ insert into public.club_reminders_sent (club_id, profile_id, meetup_id, occurrence)
  select '57a00000-0000-4000-8000-000000000001', ben, '57b00000-0000-4000-8000-000000000001', 0 from claims
  on conflict do nothing returning 1 $$, 'one reminder per person and date');

select is(public.member_space_data('57000000-0000-4000-8000-000000000001', (select ben from claims)) #>> '{club_reminders,0,meeting}',
  'Chapter 1', 'export lists reminders');
select is(public.member_space_data('57000000-0000-4000-8000-000000000001', tests.get_supabase_uid('ce_owner')) #>> '{club_emails_sent,0,subject}',
  'Hello', 'export lists emails the person wrote');
select public.erase_member_space('57000000-0000-4000-8000-000000000001', (select ben from claims));
select is_empty($$ select 1 from public.club_reminders_sent $$, 'erase and leave take the reminders');
delete from public.products where id = '57a00000-0000-4000-8000-000000000001';
select is_empty($$ select 1 from public.club_emails $$, 'deleting the club takes its emails');

select * from finish(true);
rollback;
