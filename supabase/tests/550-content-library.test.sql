-- Content library: reuse across programs, progress and locks per program, delete blocked in use,
-- one-space wall, copies, RLS, space delete.
begin;
select plan(43);
select tests.one_organization();

do $$
declare
  sp uuid := '55000000-0000-4000-8000-000000000001';
  sp2 uuid := '55000000-0000-4000-8000-000000000002';
  p1 uuid := '55a00000-0000-4000-8000-000000000001';
  p2 uuid := '55a00000-0000-4000-8000-000000000002';
  other uuid := '55a00000-0000-4000-8000-000000000003';
  coaching uuid := '55a00000-0000-4000-8000-000000000004';
  l1 uuid := '55b00000-0000-4000-8000-000000000001';
  l2 uuid := '55b00000-0000-4000-8000-000000000002';
  l_loose uuid := '55b00000-0000-4000-8000-000000000003';
  s1 uuid := '55c00000-0000-4000-8000-000000000001';
  s2 uuid := '55c00000-0000-4000-8000-000000000002';
  s_loose uuid := '55c00000-0000-4000-8000-000000000003';
  r1 uuid := '55d00000-0000-4000-8000-000000000001';
  r_loose uuid := '55d00000-0000-4000-8000-000000000002';
  r_late uuid := '55d00000-0000-4000-8000-000000000003';
  quiz uuid := '55e00000-0000-4000-8000-000000000001';
begin
  perform tests.create_supabase_user('lib_editor');
  perform tests.create_supabase_user('lib_other_editor');
  perform tests.create_supabase_user('lib_student');
  perform tests.create_supabase_user('lib_stranger');
  insert into public.spaces (id, slug, name, status) values (sp, 'lib-a', 'A', 'live'), (sp2, 'lib-b', 'B', 'live');
  insert into public.space_members values
    (sp, tests.get_supabase_uid('lib_editor'), 'assistant', now()),
    (sp2, tests.get_supabase_uid('lib_other_editor'), 'owner', now());
  insert into public.products (id, space_id, kind, slug, title, status) values
    (p1, sp, 'program', 'one', 'One', 'published'),
    (p2, sp, 'program', 'two', 'Two', 'published'),
    (coaching, sp, 'coaching', 'coach', 'Coach', 'published'),
    (other, sp2, 'program', 'other', 'Other', 'published');
  insert into public.lessons (id, space_id, title, status) values
    (l1, sp, 'Shared', 'published'), (l2, sp, 'After', 'published'), (l_loose, sp, 'Loose', 'published');
  insert into public.steps (id, space_id, title, status) values
    (s1, sp, 'First', 'published'), (s2, sp, 'Second', 'published'), (s_loose, sp, 'Loose step', 'published');
  insert into public.resources (id, space_id, kind, title, file_path) values
    (r1, sp, 'document', 'Handout', sp || '/library/h.pdf'),
    (r_loose, sp, 'text', 'Loose words', null),
    (r_late, sp, 'text', 'Late words', null);
  insert into public.lesson_steps (lesson_id, step_id, position) values (l1, s1, 0), (l2, s2, 0);
  insert into public.parts (step_id, resource_id, position) values (s1, r1, 0), (s2, r_late, 0);
  insert into public.parts (id, step_id, kind, position, pass_percent) values (quiz, s1, 'quiz', 1, 50);
  insert into public.quiz_questions (id, part_id, prompt) values ('55f00000-0000-4000-8000-000000000001', quiz, 'Q');
  insert into public.quiz_options (id, question_id, label, position) values
    ('55f00000-0000-4000-8000-00000000000a', '55f00000-0000-4000-8000-000000000001', 'Right', 0),
    ('55f00000-0000-4000-8000-00000000000b', '55f00000-0000-4000-8000-000000000001', 'Wrong', 1);
  insert into public.quiz_keys (option_id) values ('55f00000-0000-4000-8000-00000000000a');
  -- One: l2 opens after s1. Two: l2 opens after the quiz.
  insert into public.program_lessons (program_id, lesson_id, position, unlock_after_step_id, unlock_quiz_part_id) values
    (p1, l1, 0, null, null), (p1, l2, 1, s1, null), (p2, l1, 0, null, null), (p2, l2, 1, null, quiz);
  insert into public.grants (product_id, profile_id, source) values
    (p1, tests.get_supabase_uid('lib_student'), 'manual'), (p2, tests.get_supabase_uid('lib_student'), 'manual');
end $$;

-- Member: progress and locks count per program.
select tests.authenticate_as('lib_student');
select results_eq($$ select title from public.resources $$, $$ values ('Handout'::text) $$, 'member reads only resources of open steps');
select ok(not public.can_read_step('55c00000-0000-4000-8000-000000000002'), 'locked in both programs');
select lives_ok($$ insert into public.step_progress (profile_id, program_id, step_id)
  values (auth.uid(), '55a00000-0000-4000-8000-000000000001', '55c00000-0000-4000-8000-000000000001') $$, 'complete in One');
select ok(public.step_open_in('55a00000-0000-4000-8000-000000000001', '55c00000-0000-4000-8000-000000000002'), 'step lock open in One');
select ok(not public.step_open_in('55a00000-0000-4000-8000-000000000002', '55c00000-0000-4000-8000-000000000002'), 'quiz lock still closed in Two');
select ok(public.can_read_step('55c00000-0000-4000-8000-000000000002'), 'open in one program is enough to read');
select results_eq($$ select completed, total from public.program_progress('55a00000-0000-4000-8000-000000000001') $$, $$ values (1, 2) $$, 'One: 1 of 2');
select results_eq($$ select completed, total from public.program_progress('55a00000-0000-4000-8000-000000000002') $$, $$ values (0, 2) $$, 'Two: 0 of 2');
select throws_ok($$ insert into public.step_progress (profile_id, program_id, step_id)
  values (auth.uid(), '55a00000-0000-4000-8000-000000000002', '55c00000-0000-4000-8000-000000000002') $$, '42501', null, 'no progress on a step closed in that program');
select throws_ok($$ insert into public.step_progress (profile_id, program_id, step_id)
  values (auth.uid(), '55a00000-0000-4000-8000-000000000003', '55c00000-0000-4000-8000-000000000001') $$, '42501', null, 'no progress in a program without the step');
select results_eq($$ select passed from public.submit_quiz('55a00000-0000-4000-8000-000000000001', '55e00000-0000-4000-8000-000000000001',
  array['55f00000-0000-4000-8000-00000000000a']::uuid[]) $$, $$ values (true) $$, 'quiz passed in One');
select ok(not public.step_open_in('55a00000-0000-4000-8000-000000000002', '55c00000-0000-4000-8000-000000000002'), 'a pass in One does not open Two');
select throws_ok($$ select public.submit_quiz('55a00000-0000-4000-8000-000000000003', '55e00000-0000-4000-8000-000000000001', '{}') $$,
  '42501', null, 'no quiz in a program without it');
select is_empty($$ select 1 from public.lessons where title = 'Loose' $$, 'member never sees an unplaced lesson');
select is_empty($$ select 1 from public.steps where title = 'Loose step' $$, 'member never sees an unplaced step');
select throws_ok($$ insert into public.resources (space_id, kind, title) values ('55000000-0000-4000-8000-000000000001', 'text', 'X') $$,
  '42501', null, 'member cannot add content');
select throws_ok($$ select public.copy_content('steps', '55c00000-0000-4000-8000-000000000001') $$, '42501', null, 'member cannot copy content');

select tests.authenticate_as('lib_stranger');
select is_empty($$ select 1 from public.resources $$, 'no grant, no resources');
select results_eq($$ select count(*)::int from public.program_lessons where program_id = '55a00000-0000-4000-8000-000000000001' $$,
  $$ values (2) $$, 'outline of a published program is public');

select tests.authenticate_as('lib_other_editor');
select is_empty($$ select 1 from public.resources $$, 'another space sees nothing of this library');
select throws_ok($$ insert into public.program_lessons (program_id, lesson_id)
  values ('55a00000-0000-4000-8000-000000000003', '55b00000-0000-4000-8000-000000000001') $$, '23514', null, 'a lesson stays in its space');

-- Editor.
select tests.authenticate_as('lib_editor');
select results_eq($$ select count(*)::int from public.resources $$, $$ values (3) $$, 'editor reads the whole library');
select throws_ok($$ delete from public.resources where id = '55d00000-0000-4000-8000-000000000001' $$, '23503', null, 'resource in use stays');
select throws_ok($$ delete from public.steps where id = '55c00000-0000-4000-8000-000000000001' $$, '23503', null, 'step in use stays');
select throws_ok($$ delete from public.lessons where id = '55b00000-0000-4000-8000-000000000001' $$, '23503', null, 'lesson in use stays');
select lives_ok($$ delete from public.resources where id = '55d00000-0000-4000-8000-000000000002' $$, 'unused resource goes');
select throws_ok($$ insert into public.program_lessons (program_id, lesson_id)
  values ('55a00000-0000-4000-8000-000000000004', '55b00000-0000-4000-8000-000000000003') $$, '23514', null, 'lessons go in programs only');
select throws_ok($$ insert into public.program_lessons (program_id, lesson_id)
  values ('55a00000-0000-4000-8000-000000000001', '55b00000-0000-4000-8000-000000000001') $$, '23505', null, 'a lesson once per program');
select throws_ok($$ insert into public.resources (space_id, kind, title, url)
  values ('55000000-0000-4000-8000-000000000001', 'link', 'Bad', 'javascript:alert(1)') $$, '23514', null, 'links are http only');
select throws_ok($$ insert into public.parts (step_id) values ('55c00000-0000-4000-8000-000000000001') $$, '23514', null, 'a part is a resource or a quiz');

create temp table copies (what text primary key, id uuid);
insert into copies values
  ('step', public.copy_content('steps', '55c00000-0000-4000-8000-000000000001')),
  ('lesson', public.copy_content('lessons', '55b00000-0000-4000-8000-000000000001')),
  ('resource', public.copy_content('resources', '55d00000-0000-4000-8000-000000000001'));
select results_eq($$ select s.title, s.status, count(p.id)::int, count(p.resource_id)::int from public.steps s join copies c on c.id = s.id
  left join public.parts p on p.step_id = s.id group by 1, 2 $$, $$ values ('Copy of First'::text, 'draft'::text, 2, 1) $$, 'step copy: draft, same resource, own quiz');
select results_eq($$ select o.label, exists (select 1 from public.quiz_keys k where k.option_id = o.id) from public.quiz_options o
  join public.quiz_questions q on q.id = o.question_id join public.parts p on p.id = q.part_id join copies c on c.id = p.step_id order by o.position $$,
  $$ values ('Right'::text, true), ('Wrong', false) $$, 'quiz copy keeps options and key');
select results_eq($$ select step_id from public.lesson_steps ls join copies c on c.id = ls.lesson_id $$,
  $$ values ('55c00000-0000-4000-8000-000000000001'::uuid) $$, 'lesson copy holds the same steps');
select results_eq($$ select title, file_path from public.resources r join copies c on c.id = r.id $$,
  $$ values ('Copy of Handout'::text, '55000000-0000-4000-8000-000000000001/library/h.pdf'::text) $$, 'resource copy shares the file');

-- Taking a step or lesson out clears the locks that waited for it, in that program only.
delete from public.program_lessons where program_id = '55a00000-0000-4000-8000-000000000002' and lesson_id = '55b00000-0000-4000-8000-000000000001';
select is((select unlock_quiz_part_id from public.program_lessons where program_id = '55a00000-0000-4000-8000-000000000002'), null, 'quiz lock cleared with its lesson');
select is((select unlock_after_step_id from public.program_lessons where program_id = '55a00000-0000-4000-8000-000000000001' and position = 1),
  '55c00000-0000-4000-8000-000000000001'::uuid, 'the other program keeps its lock');
select tests.authenticate_as('lib_student');
select ok(public.step_open_in('55a00000-0000-4000-8000-000000000002', '55c00000-0000-4000-8000-000000000002'), 'the lesson is open now');
select tests.authenticate_as('lib_editor');
delete from public.lesson_steps where lesson_id = '55b00000-0000-4000-8000-000000000001';
select is((select unlock_after_step_id from public.program_lessons where program_id = '55a00000-0000-4000-8000-000000000001' and position = 1), null, 'step lock cleared with its step');

-- Deleting a program keeps its content.
select tests.authenticate_as('lib_editor');
delete from public.products where id = '55a00000-0000-4000-8000-000000000001';
select results_eq($$ select count(*)::int from public.lessons where title in ('Shared', 'After') $$, $$ values (2) $$, 'program delete keeps lessons');
reset role;
select is((select count(*)::int from public.step_progress where program_id = '55a00000-0000-4000-8000-000000000001'), 0, 'its progress goes');

-- Copies share a file: it leaves storage only when no row uses it.
delete from public.resources where title = 'Copy of Handout';
select is_empty($$ select 1 from public.storage_trash_take() where path like '55000000%' $$, 'shared file kept');

select lives_ok($$ delete from public.spaces where id = '55000000-0000-4000-8000-000000000001' $$, 'space delete takes its library along');
select is((select count(*)::int from public.resources where space_id = '55000000-0000-4000-8000-000000000001')
  + (select count(*)::int from public.steps where space_id = '55000000-0000-4000-8000-000000000001')
  + (select count(*)::int from public.lessons where space_id = '55000000-0000-4000-8000-000000000001'), 0, 'nothing left');

select * from finish(true);
rollback;
