-- can_read_step: grant, publish state, module lock (G7), drip (G8), staff preview.
begin;
select plan(13);
select tests.one_organization();

do $$
declare
  sp uuid := '11111111-1111-4111-8111-111111111111';
  prog uuid := 'a0000000-0000-4000-8000-000000000001';
  m_open uuid := 'b0000000-0000-4000-8000-000000000001';
  m_locked uuid := 'b0000000-0000-4000-8000-000000000002';
  m_drip_due uuid := 'b0000000-0000-4000-8000-000000000003';
  m_drip_later uuid := 'b0000000-0000-4000-8000-000000000004';
  m_dated uuid := 'b0000000-0000-4000-8000-000000000005';
begin
  perform tests.create_supabase_user('student');
  perform tests.create_supabase_user('stranger');
  perform tests.create_supabase_user('assistant');

  insert into public.spaces (id, slug, name, status) values (sp, 'alexander', 'Alexander', 'live');
  insert into public.space_members values (sp, tests.get_supabase_uid('assistant'), 'assistant', now());
  insert into public.products (id, space_id, kind, slug, title, status)
    values (prog, sp, 'program', 'rope-1', 'Rope 1', 'published');

  insert into public.lessons (id, space_id, title, status) values
    (m_open, sp, 'Open', 'published'),
    (m_locked, sp, 'Locked', 'published'),
    (m_drip_due, sp, 'Drip due', 'published'),
    (m_drip_later, sp, 'Drip later', 'published'),
    (m_dated, sp, 'Dated', 'published');
  insert into public.program_lessons (program_id, lesson_id, position) values
    (prog, m_open, 0),
    (prog, m_locked, 1),
    (prog, m_drip_due, 2),
    (prog, m_drip_later, 3),
    (prog, m_dated, 4);

  insert into public.steps (id, space_id, title, status) values
    ('c0000000-0000-4000-8000-000000000001', sp, 'Intro', 'published'),
    ('c0000000-0000-4000-8000-000000000002', sp, 'Draft', 'draft'),
    ('c0000000-0000-4000-8000-000000000003', sp, 'After intro', 'published'),
    ('c0000000-0000-4000-8000-000000000004', sp, 'Week 1', 'published'),
    ('c0000000-0000-4000-8000-000000000005', sp, 'Week 4', 'published'),
    ('c0000000-0000-4000-8000-000000000006', sp, 'Future', 'published');
  insert into public.lesson_steps (lesson_id, step_id, position) values
    (m_open, 'c0000000-0000-4000-8000-000000000001', 0),
    (m_open, 'c0000000-0000-4000-8000-000000000002', 1),
    (m_locked, 'c0000000-0000-4000-8000-000000000003', 0),
    (m_drip_due, 'c0000000-0000-4000-8000-000000000004', 0),
    (m_drip_later, 'c0000000-0000-4000-8000-000000000005', 0),
    (m_dated, 'c0000000-0000-4000-8000-000000000006', 0);

  update public.program_lessons set unlock_after_step_id = 'c0000000-0000-4000-8000-000000000001' where lesson_id = m_locked;
  update public.program_lessons set release_after_days = 5 where lesson_id = m_drip_due;
  update public.program_lessons set release_after_days = 30 where lesson_id = m_drip_later;
  update public.program_lessons set release_at = now() + interval '1 day' where lesson_id = m_dated;

  insert into public.resources (id, space_id, kind, title, body) values
    ('d0000000-0000-4000-8000-000000000001', sp, 'text', 'Intro text', '{"doc": "intro"}');
  insert into public.parts (step_id, resource_id) values
    ('c0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000001');

  insert into public.grants (product_id, profile_id, source, granted_at)
    values (prog, tests.get_supabase_uid('student'), 'manual', now() - interval '10 days');
end $$;

select tests.authenticate_as('student');
select ok(public.can_read_step('c0000000-0000-4000-8000-000000000001'), 'granted student reads open step');
select ok(not public.can_read_step('c0000000-0000-4000-8000-000000000002'), 'draft step hidden');
select ok(not public.can_read_step('c0000000-0000-4000-8000-000000000003'), 'locked module closed before unlock step');
select ok(public.can_read_step('c0000000-0000-4000-8000-000000000004'), 'drip day 5 open at day 10');
select ok(not public.can_read_step('c0000000-0000-4000-8000-000000000005'), 'drip day 30 closed at day 10');
select ok(not public.can_read_step('c0000000-0000-4000-8000-000000000006'), 'future release_at closed');
select isnt_empty($$ select 1 from public.parts $$, 'student reads parts of open step');

select lives_ok($$ insert into public.step_progress (profile_id, program_id, step_id)
  values (auth.uid(), 'a0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001') $$, 'complete open step');
select ok(public.can_read_step('c0000000-0000-4000-8000-000000000003'), 'locked module opens after unlock step');
select results_eq($$ select completed, total from public.program_progress('a0000000-0000-4000-8000-000000000001') $$,
  $$ values (1, 5) $$, 'progress counts published steps only');
select throws_ok($$ insert into public.step_progress (profile_id, program_id, step_id)
  values (auth.uid(), 'a0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000005') $$, '42501', null, 'cannot complete undripped step');

select tests.authenticate_as('stranger');
select is_empty($$ select 1 from public.parts $$, 'no grant, no parts');

select tests.authenticate_as('assistant');
select ok(public.can_read_step('c0000000-0000-4000-8000-000000000002'), 'staff previews draft step');

select * from finish(true);
rollback;
