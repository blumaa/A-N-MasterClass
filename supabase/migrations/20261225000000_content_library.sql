-- G35-G42 step 2: Content library. Each space owns resources, steps and lessons; placements put
-- them in a step, lesson or program. Same row placed in many places: one edit shows everywhere.
--   resources -> parts (placement in a step) -> steps -> lesson_steps -> lessons -> program_lessons -> program
-- Lock and drip sit on program_lessons. Progress and quiz attempts count per program.
-- Additive: old modules table and old content columns on parts/steps stay until a contract migration.
-- Backfill keeps ids: lesson id = module id, resource id = part id.

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces (id) on delete cascade,
  title text not null check (length(trim(title)) > 0),
  description text,
  status text not null default 'draft' check (status in ('draft', 'published')),
  created_at timestamptz not null default now()
);
create index lessons_space on public.lessons (space_id, title);

insert into public.lessons (id, space_id, title, description, status, created_at)
select m.id, p.space_id, m.title, m.description, m.status, m.created_at
from public.modules m join public.products p on p.id = m.program_id;

-- Foreign keys from a placement to its content have no cascade: deleting content in use fails.
-- program_id points at products so a space delete drops the placements before that check runs.
create table public.program_lessons (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.products (id) on delete cascade,
  lesson_id uuid not null constraint program_lessons_lesson_fk references public.lessons (id),
  position integer not null default 0,
  unlock_after_step_id uuid references public.steps (id) on delete set null,
  unlock_quiz_part_id uuid constraint program_lessons_unlock_quiz_fk references public.parts (id) on delete set null,
  release_after_days integer constraint program_lessons_release_after_days check (release_after_days >= 0),
  release_at timestamptz,
  constraint program_lessons_once unique (program_id, lesson_id)
);
create index program_lessons_order on public.program_lessons (program_id, position);
create index program_lessons_lesson on public.program_lessons (lesson_id);

insert into public.program_lessons
  (program_id, lesson_id, position, unlock_after_step_id, unlock_quiz_part_id, release_after_days, release_at)
select program_id, id, position, unlock_after_step_id, unlock_quiz_part_id, release_after_days, release_at
from public.modules;

alter table public.steps add column space_id uuid references public.spaces (id) on delete cascade;
update public.steps s set space_id = l.space_id from public.lessons l where l.id = s.module_id;
alter table public.steps alter column space_id set not null;
create index steps_space on public.steps (space_id, title);
-- A step outlives its old module (deleting a program never deletes content).
alter table public.steps alter column module_id drop not null;
alter table public.steps drop constraint steps_module_id_fkey;
alter table public.steps add constraint steps_module_id_fkey
  foreign key (module_id) references public.modules (id) on delete set null;

create table public.lesson_steps (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  step_id uuid not null constraint lesson_steps_step_fk references public.steps (id),
  position integer not null default 0,
  constraint lesson_steps_once unique (lesson_id, step_id)
);
create index lesson_steps_order on public.lesson_steps (lesson_id, position);
create index lesson_steps_step on public.lesson_steps (step_id);

insert into public.lesson_steps (lesson_id, step_id, position)
select module_id, id, position from public.steps where module_id is not null;

-- One picture, video, audio file, document, text or link. Created empty and filled after; members
-- never see an empty one. Files sit in the bucket `resources`, in the space's folder.
create table public.resources (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces (id) on delete cascade,
  kind text not null constraint resources_kind check (kind in ('picture', 'video', 'audio', 'document', 'text', 'link')),
  title text not null constraint resources_title check (btrim(title) <> '' and char_length(title) <= 200),
  body jsonb,
  url text constraint resources_url check (url ~ '^https?://' and char_length(url) <= 2000),
  vimeo_id text constraint resources_vimeo_ref check (vimeo_id ~ '^[0-9]+(?:/[0-9a-f]+)?$'),
  aspect numeric check (aspect > 0),
  file_path text,
  file_size bigint constraint resources_file_size check (file_size >= 0),
  alt_text text constraint resources_alt_text check (char_length(alt_text) <= 500),
  tags text[] not null default '{}' constraint resources_tags check (cardinality(tags) <= 20),
  created_at timestamptz not null default now()
);
create index resources_space on public.resources (space_id, created_at desc);

insert into public.resources (id, space_id, kind, title, body, vimeo_id, aspect, file_path, file_size, alt_text, created_at)
select pt.id, s.space_id, k.kind,
       left(coalesce(nullif(btrim(pt.title), ''), s.title || ': ' || k.kind), 200),
       pt.body, pt.vimeo_id, pt.aspect, pt.file_path, pt.file_size, pt.alt_text, pt.created_at
from public.parts pt
join public.steps s on s.id = pt.step_id
cross join lateral (select case pt.kind when 'image' then 'picture' when 'download' then 'document'
                                        when 'embed' then 'link' else pt.kind end as kind) k
where pt.kind <> 'quiz';

-- parts = what a step holds: a placed resource, or a quiz. title = optional heading in that step.
-- kind stays filled on old rows until the contract migration; new rows set it only for a quiz.
alter table public.parts add column resource_id uuid constraint parts_resource_fk references public.resources (id);
update public.parts set resource_id = id where kind <> 'quiz';
alter table public.parts alter column kind drop not null;
alter table public.parts add constraint parts_resource_or_quiz
  check ((resource_id is null) = (kind is not distinct from 'quiz'));
create index parts_resource on public.parts (resource_id);

-- Progress per program.
alter table public.step_progress add column program_id uuid references public.products (id) on delete cascade;
update public.step_progress x set program_id = m.program_id
from public.steps s join public.modules m on m.id = s.module_id where s.id = x.step_id;
alter table public.step_progress drop constraint step_progress_pkey;
alter table public.step_progress add primary key (profile_id, program_id, step_id);

alter table public.quiz_attempts add column program_id uuid references public.products (id) on delete cascade;
update public.quiz_attempts x set program_id = m.program_id
from public.parts p join public.steps s on s.id = p.step_id join public.modules m on m.id = s.module_id
where p.id = x.part_id;
alter table public.quiz_attempts alter column program_id set not null;
drop index public.quiz_attempts_member;
create index quiz_attempts_member on public.quiz_attempts (profile_id, program_id, part_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Same space only (tenant wall): both sides of a placement belong to one space.
-- ---------------------------------------------------------------------------

create function public.content_same_space() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  ok boolean;
begin
  -- if/elsif, not case: each branch may only name columns of its own table.
  if tg_table_name = 'program_lessons' then
    ok := exists (select 1 from public.products p join public.lessons l on l.space_id = p.space_id
                  where p.id = new.program_id and p.kind = 'program' and l.id = new.lesson_id);
  elsif tg_table_name = 'lesson_steps' then
    ok := exists (select 1 from public.lessons l join public.steps s on s.space_id = l.space_id
                  where l.id = new.lesson_id and s.id = new.step_id);
  else
    ok := new.resource_id is null or exists (
      select 1 from public.steps s join public.resources r on r.space_id = s.space_id
      where s.id = new.step_id and r.id = new.resource_id);
  end if;
  if not ok then
    raise exception 'new row for relation "%" violates constraint "content_same_space"', tg_table_name using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke execute on function public.content_same_space() from public, anon, authenticated;
create trigger program_lessons_same_space before insert or update of program_id, lesson_id on public.program_lessons
  for each row execute function public.content_same_space();
create trigger lesson_steps_same_space before insert or update of lesson_id, step_id on public.lesson_steps
  for each row execute function public.content_same_space();
create trigger parts_same_space before insert or update of step_id, resource_id on public.parts
  for each row execute function public.content_same_space();

-- ---------------------------------------------------------------------------
-- Access
-- ---------------------------------------------------------------------------

create or replace function public.step_space(target_step uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select s.space_id from public.steps s where s.id = target_step;
$$;

-- Step is placed in the program (any lesson, any status).
create function public.step_in_program(target_program uuid, target_step uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.program_lessons pl join public.lesson_steps ls on ls.lesson_id = pl.lesson_id
    where pl.program_id = target_program and ls.step_id = target_step);
$$;

-- Taking a lesson or step out clears locks that wait for something no longer in the program:
-- members could never open what is behind them. Fake mirror: dropStaleLocks.
create function public.drop_stale_locks() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.program_lessons pl set
    unlock_after_step_id = case when public.step_in_program(pl.program_id, pl.unlock_after_step_id) then pl.unlock_after_step_id end,
    unlock_quiz_part_id = case when public.step_in_program(pl.program_id,
      (select pt.step_id from public.parts pt where pt.id = pl.unlock_quiz_part_id)) then pl.unlock_quiz_part_id end
  where (pl.unlock_after_step_id is not null or pl.unlock_quiz_part_id is not null)
    and case tg_table_name
      when 'program_lessons' then pl.program_id = (to_jsonb(old) ->> 'program_id')::uuid
      else exists (select 1 from public.program_lessons o
                   where o.program_id = pl.program_id and o.lesson_id = (to_jsonb(old) ->> 'lesson_id')::uuid)
    end;
  return null;
end;
$$;
revoke execute on function public.drop_stale_locks() from public, anon, authenticated;
create trigger program_lessons_stale_locks after delete on public.program_lessons
  for each row execute function public.drop_stale_locks();
create trigger lesson_steps_stale_locks after delete on public.lesson_steps
  for each row execute function public.drop_stale_locks();

-- The caller may open this step inside this program: step lock (G7), quiz lock (G26), drip (G8).
-- Editors always pass.
-- TS mirror: src/lib/programs/access.ts + programOutline.
create function public.step_open_in(target_program uuid, target_step uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.program_lessons pl
    join public.lessons l on l.id = pl.lesson_id
    join public.lesson_steps ls on ls.lesson_id = l.id
    join public.steps s on s.id = ls.step_id
    join public.products pr on pr.id = pl.program_id
    where pl.program_id = target_program and s.id = target_step
      and (public.has_capability(pr.space_id, 'products.edit') or (
        s.status = 'published' and l.status = 'published' and pr.status = 'published'
        and public.active_grant_at(pr.id) is not null
        and (pl.unlock_after_step_id is null
          or exists (select 1 from public.step_progress sp
                     where sp.profile_id = auth.uid() and sp.program_id = pl.program_id and sp.step_id = pl.unlock_after_step_id))
        and (pl.unlock_quiz_part_id is null
          or exists (select 1 from public.quiz_attempts qa
                     where qa.profile_id = auth.uid() and qa.program_id = pl.program_id
                       and qa.part_id = pl.unlock_quiz_part_id and qa.passed))
        and (pl.release_after_days is null
             or public.active_grant_at(pr.id) + make_interval(days => pl.release_after_days) <= now())
        and (pl.release_at is null or pl.release_at <= now())
      ))
  );
$$;

-- Open in any program that holds it. Editors read unplaced steps too.
create or replace function public.can_read_step(target_step uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(public.has_capability(public.step_space(target_step), 'products.edit'), false) or exists (
    select 1 from public.lesson_steps ls
    join public.program_lessons pl on pl.lesson_id = ls.lesson_id
    where ls.step_id = target_step and public.step_open_in(pl.program_id, target_step)
  );
$$;

create or replace function public.program_progress(target_program uuid)
returns table (completed integer, total integer)
language sql stable security invoker set search_path = '' as $$
  select count(distinct sp.step_id)::integer, count(distinct s.id)::integer
  from public.program_lessons pl
  join public.lessons l on l.id = pl.lesson_id and l.status = 'published'
  join public.lesson_steps ls on ls.lesson_id = l.id
  join public.steps s on s.id = ls.step_id and s.status = 'published'
  left join public.step_progress sp on sp.step_id = s.id and sp.program_id = pl.program_id and sp.profile_id = auth.uid()
  where pl.program_id = target_program;
$$;

alter table public.lessons enable row level security;
alter table public.program_lessons enable row level security;
alter table public.lesson_steps enable row level security;
alter table public.resources enable row level security;

-- The outline is public once published (sales page curriculum, G11); parts and resources are not.
create policy program_lessons_read on public.program_lessons for select
  using (exists (select 1 from public.products p where p.id = program_id));
create policy program_lessons_write on public.program_lessons for all
  using (public.has_capability(public.product_space(program_id), 'products.edit'))
  with check (public.has_capability(public.product_space(program_id), 'products.edit'));

create policy lessons_read on public.lessons for select
  using (public.has_capability(space_id, 'products.edit')
         or (status = 'published' and exists (select 1 from public.program_lessons pl where pl.lesson_id = lessons.id)));
create policy lessons_write on public.lessons for all
  using (public.has_capability(space_id, 'products.edit'))
  with check (public.has_capability(space_id, 'products.edit'));

create function public.lesson_space(target_lesson uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select l.space_id from public.lessons l where l.id = target_lesson;
$$;

create policy lesson_steps_read on public.lesson_steps for select
  using (exists (select 1 from public.lessons l where l.id = lesson_id));
create policy lesson_steps_write on public.lesson_steps for all
  using (public.has_capability(public.lesson_space(lesson_id), 'products.edit'))
  with check (public.has_capability(public.lesson_space(lesson_id), 'products.edit'));

drop policy steps_read on public.steps;
drop policy steps_write on public.steps;
create policy steps_read on public.steps for select
  using (public.has_capability(space_id, 'products.edit')
         or (status = 'published' and exists (select 1 from public.lesson_steps ls where ls.step_id = steps.id)));
create policy steps_write on public.steps for all
  using (public.has_capability(space_id, 'products.edit'))
  with check (public.has_capability(space_id, 'products.edit'));

-- A resource follows the steps that hold it.
create policy resources_read on public.resources for select
  using (public.has_capability(space_id, 'products.edit')
         or exists (select 1 from public.parts pt where pt.resource_id = resources.id));
create policy resources_write on public.resources for all
  using (public.has_capability(space_id, 'products.edit'))
  with check (public.has_capability(space_id, 'products.edit'));

drop policy step_progress_insert on public.step_progress;
create policy step_progress_insert on public.step_progress for insert
  with check (profile_id = auth.uid() and public.step_open_in(program_id, step_id));

-- ---------------------------------------------------------------------------
-- Quiz and certificate per program
-- ---------------------------------------------------------------------------

drop function public.submit_quiz(uuid, uuid[]);
-- Grade picked options against the key and store the attempt. A question is right when the picked
-- options are exactly its correct ones. Score: percent of questions right, rounded.
-- Same rules as gradeQuiz in src/lib/programs/quiz.ts.
create function public.submit_quiz(target_program uuid, target_part uuid, picked uuid[]) returns public.quiz_attempts
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  p public.parts;
  total integer;
  right_ids uuid[];
  pct integer;
  result public.quiz_attempts;
begin
  select * into p from public.parts where id = target_part;
  if uid is null or p.id is null or p.kind is distinct from 'quiz' or not public.step_open_in(target_program, p.step_id) then
    raise exception 'quiz not open' using errcode = '42501';
  end if;
  select count(*) into total from public.quiz_questions where part_id = target_part;
  if total = 0 then
    raise exception 'new row for relation "quiz_attempts" violates constraint "quiz_empty"' using errcode = '23514';
  end if;
  select coalesce(array_agg(q.id order by q.position, q.id), '{}') into right_ids
  from public.quiz_questions q
  where q.part_id = target_part
    and not exists (
      select 1 from public.quiz_options o
      where o.question_id = q.id
        and (o.id = any (coalesce(picked, '{}'))) <> exists (select 1 from public.quiz_keys k where k.option_id = o.id));
  pct := round(100.0 * cardinality(right_ids) / total);
  insert into public.quiz_attempts (program_id, part_id, profile_id, score, passed, correct_question_ids)
  values (target_program, target_part, uid, pct, p.pass_percent is null or pct >= p.pass_percent, right_ids)
  returning * into result;
  return result;
end;
$$;
revoke execute on function public.submit_quiz(uuid, uuid, uuid[]) from public, anon;
grant execute on function public.submit_quiz(uuid, uuid, uuid[]) to authenticated, service_role;

create or replace function public.issue_certificate(target_program uuid) returns public.certificates
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  prog public.products;
  progress record;
  result public.certificates;
begin
  select * into prog from public.products where id = target_program;
  if uid is null or prog.id is null or prog.kind <> 'program' or prog.status <> 'published'
     or public.active_grant_at(target_program) is null then
    raise exception 'program not open' using errcode = '42501';
  end if;
  if not prog.certificates then
    raise exception 'new row for relation "certificates" violates constraint "certificates_off"' using errcode = '23514';
  end if;
  select * into result from public.certificates where program_id = target_program and profile_id = uid;
  if found then
    return result;
  end if;
  select * into progress from public.program_progress(target_program);
  if progress.total = 0 or progress.completed < progress.total then
    raise exception 'new row for relation "certificates" violates constraint "certificate_not_earned"'
      using errcode = '23514';
  end if;
  insert into public.certificates (program_id, profile_id) values (target_program, uid)
  on conflict (program_id, profile_id) do nothing;
  select * into result from public.certificates where program_id = target_program and profile_id = uid;
  return result;
end;
$$;

-- ---------------------------------------------------------------------------
-- Studio commands: order and copies
-- ---------------------------------------------------------------------------

create or replace function public.move_row(target_table text, target_id uuid, direction text) returns void
language plpgsql security invoker set search_path = '' as $$
declare
  scope_col text;
  scope_id uuid;
  my_pos integer;
  other_id uuid;
  other_pos integer;
begin
  scope_col := case target_table
    when 'program_lessons' then 'program_id'
    when 'lesson_steps' then 'lesson_id'
    when 'parts' then 'step_id'
    when 'channels' then 'access_group_id'
  end;
  if scope_col is null then
    raise exception 'move_row: unknown table %', target_table using errcode = '22023';
  end if;
  if direction not in ('up', 'down') then
    raise exception 'move_row: direction must be up or down' using errcode = '22023';
  end if;

  execute format('select %I, position from public.%I where id = $1 for update', scope_col, target_table)
    into scope_id, my_pos using target_id;
  if scope_id is null then
    return;
  end if;

  execute format(
    'select id, position from public.%I where %I = $1 and id <> $2 and %s order by position %s, id limit 1 for update',
    target_table, scope_col,
    case direction when 'up' then 'position <= $3' else 'position >= $3' end,
    case direction when 'up' then 'desc' else 'asc' end
  ) into other_id, other_pos using scope_id, target_id, my_pos;
  if other_id is null then
    return;
  end if;
  -- Equal positions (legacy rows): nudge so the swap still changes the order.
  if other_pos = my_pos then
    other_pos := case direction when 'up' then my_pos - 1 else my_pos + 1 end;
  end if;

  execute format('update public.%I set position = $1 where id = $2', target_table) using other_pos, target_id;
  execute format('update public.%I set position = $1 where id = $2', target_table) using my_pos, other_id;
end;
$$;

-- "Make a copy" (security invoker: RLS decides who may). Returns the new id. A copied resource
-- shares the file; a copied step gets the same resources and its own quizzes; a copied lesson
-- holds the same steps. Copies of steps and lessons start as drafts.
create function public.copy_content(target_table text, target_id uuid) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  new_id uuid := gen_random_uuid();
  pt record;
  q record;
  o record;
  new_part uuid;
  new_question uuid;
  new_option uuid;
begin
  if target_table = 'resources' then
    insert into public.resources (id, space_id, kind, title, body, url, vimeo_id, aspect, file_path, file_size, alt_text, tags)
    select new_id, space_id, kind, left('Copy of ' || title, 200), body, url, vimeo_id, aspect, file_path, file_size, alt_text, tags
    from public.resources where id = target_id;
  elsif target_table = 'lessons' then
    insert into public.lessons (id, space_id, title, description)
    select new_id, space_id, 'Copy of ' || title, description from public.lessons where id = target_id;
  elsif target_table = 'steps' then
    insert into public.steps (id, space_id, title, description)
    select new_id, space_id, 'Copy of ' || title, description from public.steps where id = target_id;
  else
    raise exception 'copy_content: unknown table %', target_table using errcode = '22023';
  end if;
  if not found then
    raise exception 'content not found' using errcode = '42501';
  end if;

  if target_table = 'lessons' then
    insert into public.lesson_steps (lesson_id, step_id, position)
    select new_id, step_id, position from public.lesson_steps where lesson_id = target_id;
  elsif target_table = 'steps' then
    for pt in select * from public.parts where step_id = target_id loop
      insert into public.parts (step_id, kind, title, position, pass_percent, resource_id)
      values (new_id, case when pt.kind = 'quiz' then 'quiz' end, pt.title, pt.position, pt.pass_percent, pt.resource_id)
      returning id into new_part;
      for q in select * from public.quiz_questions where part_id = pt.id loop
        insert into public.quiz_questions (part_id, prompt, position, multiple)
        values (new_part, q.prompt, q.position, q.multiple) returning id into new_question;
        for o in select x.*, exists (select 1 from public.quiz_keys k where k.option_id = x.id) as correct
                 from public.quiz_options x where x.question_id = q.id loop
          insert into public.quiz_options (question_id, label, position)
          values (new_question, o.label, o.position) returning id into new_option;
          if o.correct then
            insert into public.quiz_keys (option_id) values (new_option);
          end if;
        end loop;
      end loop;
    end loop;
  end if;
  return new_id;
end;
$$;
revoke execute on function public.copy_content(text, uuid) from public, anon;
grant execute on function public.copy_content(text, uuid) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Storage cleanup and member data
-- ---------------------------------------------------------------------------

create or replace function public.storage_columns() returns table (tbl text, col text, bucket text)
language sql immutable set search_path = '' as $$
  values
    ('parts', 'file_path', 'resources'),
    ('resources', 'file_path', 'resources'),
    ('product_files', 'file_path', 'resources'),
    ('episodes', 'audio_path', 'resources'),
    ('post_photos', 'path', 'community'),
    ('post_photos', 'thumb_path', 'community'),
    ('messages', 'attachment_path', 'community'),
    ('products', 'cover_path', 'site'),
    ('space_branding', 'logo_path', 'site'),
    ('space_branding', 'favicon_path', 'site'),
    ('person_profiles', 'avatar_path', 'site');
$$;
create trigger resources_storage_trash after delete or update of file_path on public.resources
  for each row execute function public.queue_storage_trash('resources', 'file_path');

create or replace function public.member_space_data(target_space uuid, target_profile uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  with sp as (select public.space_product_ids(target_space) as id),
  steps as (
    select s.id from public.steps s where s.space_id = target_space
  ),
  parts as (select p.id from public.parts p where p.step_id in (select id from steps)),
  channels as (select c.id from public.channels c where c.community_id in (select id from sp))
  select jsonb_build_object(
    'account', (select jsonb_build_object('email', p.email) from public.profiles p where p.id = target_profile),
    'profile', (select to_jsonb(r) - 'profile_id' from public.person_profiles r
                join public.space_profiles s on s.profile_id = r.profile_id
                where s.space_id = target_space and r.profile_id = target_profile),
    'role', (select r.role from public.space_members r where r.space_id = target_space and r.profile_id = target_profile),
    'access', coalesce((select jsonb_agg(jsonb_build_object('product', pr.title, 'source', g.source, 'status', g.status,
                         'granted_at', g.granted_at, 'expires_at', g.expires_at) order by g.granted_at)
                       from public.grants g join public.products pr on pr.id = g.product_id
                       where g.profile_id = target_profile and g.product_id in (select id from sp)), '[]'),
    'orders', coalesce((select jsonb_agg(jsonb_build_object('id', o.id, 'email', o.email, 'amount_cents', o.amount_cents,
                         'currency', o.currency, 'status', o.status, 'created_at', o.created_at) order by o.created_at)
                       from public.orders o where o.space_id = target_space and o.profile_id = target_profile), '[]'),
    'subscriptions', coalesce((select jsonb_agg(to_jsonb(s) - 'profile_id' - 'space_id' order by s.created_at)
                       from public.subscriptions s where s.space_id = target_space and s.profile_id = target_profile), '[]'),
    'contact', (select to_jsonb(c) - 'space_id' - 'profile_id' from public.contacts c
                where c.space_id = target_space and c.profile_id = target_profile),
    'progress', coalesce((select jsonb_agg(jsonb_build_object('program_id', x.program_id, 'step_id', x.step_id, 'completed_at', x.completed_at) order by x.completed_at)
                       from public.step_progress x where x.profile_id = target_profile and x.step_id in (select id from steps)), '[]'),
    'video_positions', coalesce((select jsonb_agg(jsonb_build_object('part_id', v.part_id, 'seconds', v.last_position_s, 'updated_at', v.updated_at))
                       from public.video_position v where v.profile_id = target_profile and v.part_id in (select id from parts)), '[]'),
    'quiz_attempts', coalesce((select jsonb_agg(to_jsonb(q) - 'profile_id' order by q.created_at)
                       from public.quiz_attempts q where q.profile_id = target_profile and q.part_id in (select id from parts)), '[]'),
    'certificates', coalesce((select jsonb_agg(to_jsonb(c) - 'profile_id' order by c.issued_at)
                       from public.certificates c where c.profile_id = target_profile and c.program_id in (select id from sp)), '[]'),
    'posts', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'body', p.body, 'created_at', p.created_at) order by p.created_at)
                       from public.posts p where p.author_id = target_profile and p.channel_id in (select id from channels)), '[]'),
    'comments', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'on', c.target_type, 'body', c.body, 'created_at', c.created_at) order by c.created_at)
                       from public.comments c where c.space_id = target_space and c.author_id = target_profile), '[]'),
    'reactions', coalesce((select jsonb_agg(jsonb_build_object('on', r.target_type, 'target_id', r.target_id, 'emoji', r.emoji, 'created_at', r.created_at) order by r.created_at)
                       from public.reactions r where r.profile_id = target_profile and (
                         (r.target_type = 'post' and r.target_id in (select p.id from public.posts p where p.channel_id in (select id from channels)))
                         or (r.target_type = 'comment' and r.target_id in (select c.id from public.comments c where c.space_id = target_space)))), '[]'),
    'messages', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'body', m.body, 'attachment', m.attachment_name, 'created_at', m.created_at) order by m.created_at)
                       from public.messages m where m.author_id = target_profile and (
                         m.channel_id in (select id from channels)
                         or m.thread_id in (select t.id from public.dm_threads t where t.community_id in (select id from sp)))), '[]'),
    'challenge_entries', coalesce((select jsonb_agg(jsonb_build_object('challenge', ch.title, 'body', e.body, 'created_at', e.created_at) order by e.created_at)
                       from public.challenge_entries e join public.challenges ch on ch.id = e.challenge_id
                       where e.profile_id = target_profile and ch.community_id in (select id from sp)), '[]'),
    'meetup_rsvps', coalesce((select jsonb_agg(jsonb_build_object('meetup', mt.title, 'occurrence', r.occurrence, 'created_at', r.created_at) order by r.created_at)
                       from public.meetup_rsvps r join public.meetups mt on mt.id = r.meetup_id
                       where r.profile_id = target_profile and mt.community_id in (select id from sp)), '[]'),
    'points', coalesce((select jsonb_agg(jsonb_build_object('reason', l.reason, 'points', l.points, 'created_at', l.created_at) order by l.created_at)
                       from public.points_ledger l where l.profile_id = target_profile and l.community_id in (select id from sp)), '[]'),
    'coaching_sessions', coalesce((select jsonb_agg(jsonb_build_object('title', s.title, 'starts_at', s.starts_at, 'ends_at', s.ends_at,
                         'status', s.status, 'agenda', s.agenda) order by s.starts_at)
                       from public.coaching_sessions s where s.space_id = target_space and s.client_id = target_profile), '[]'),
    'notifications', coalesce((select jsonb_agg(to_jsonb(n) - 'recipient_id' - 'space_id' order by n.created_at)
                       from public.notifications n where n.space_id = target_space and n.recipient_id = target_profile), '[]'),
    'notifications_sent', coalesce((select jsonb_agg(jsonb_build_object('type', n.type, 'post_id', n.post_id, 'step_id', n.step_id, 'created_at', n.created_at) order by n.created_at, n.id)
                       from public.notifications n where n.space_id = target_space and n.actor_id = target_profile), '[]'),
    'moderation_log', coalesce((select jsonb_agg(jsonb_build_object('action', l.action, 'target_type', l.target_type, 'target_id', l.target_id, 'created_at', l.created_at) order by l.created_at, l.id)
                       from public.moderation_log l where l.actor_id = target_profile and l.community_id in (select id from sp)), '[]'),
    'post_approval_members', coalesce((select jsonb_agg(jsonb_build_object('community', pr.title) order by pr.title)
                       from public.post_approval_members a join public.products pr on pr.id = a.community_id
                       where a.profile_id = target_profile and a.community_id in (select id from sp)), '[]'),
    'push_mutes', coalesce((select jsonb_agg(jsonb_build_object('type', m.type) order by m.type)
                       from public.push_mutes m where m.space_id = target_space and m.profile_id = target_profile), '[]'),
    'push_subscriptions', coalesce((select jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'user_agent', s.user_agent) order by s.created_at, s.id)
                       from public.push_subscriptions s where s.space_id = target_space and s.profile_id = target_profile), '[]'),
    'claim_tokens', coalesce((select jsonb_agg(jsonb_build_object('expires_at', t.expires_at, 'used_at', t.used_at) order by t.expires_at)
                       from public.claim_tokens t where t.space_id = target_space and t.profile_id = target_profile), '[]'),
    'channel_members', coalesce((select jsonb_agg(jsonb_build_object('channel', c.title) order by c.title)
                       from public.channel_members cm join public.channels c on c.id = cm.channel_id
                       where cm.profile_id = target_profile and cm.channel_id in (select id from channels)), '[]'),
    'channel_moderators', coalesce((select jsonb_agg(jsonb_build_object('channel', c.title) order by c.title)
                       from public.channel_moderators cm join public.channels c on c.id = cm.channel_id
                       where cm.profile_id = target_profile and cm.channel_id in (select id from channels)), '[]'),
    'community_staff', coalesce((select jsonb_agg(jsonb_build_object('community', pr.title) order by pr.title)
                       from public.space_member_communities s join public.products pr on pr.id = s.community_id
                       where s.profile_id = target_profile and s.community_id in (select id from sp)), '[]'),
    'dm_threads', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'community', pr.title) order by t.created_at, t.id)
                       from public.dm_threads t join public.products pr on pr.id = t.community_id
                       where t.community_id in (select id from sp) and target_profile in (t.a_id, t.b_id)), '[]'),
    'dm_reads', coalesce((select jsonb_agg(jsonb_build_object('thread_id', r.thread_id, 'read_at', r.read_at) order by r.read_at, r.thread_id)
                       from public.dm_reads r join public.dm_threads t on t.id = r.thread_id
                       where r.profile_id = target_profile and t.community_id in (select id from sp)), '[]'),
    'blocks', coalesce((select jsonb_agg(jsonb_build_object('community', pr.title, 'blocked', pp.display_name) order by pr.title, pp.display_name)
                       from public.blocks b join public.products pr on pr.id = b.community_id
                       left join public.person_profiles pp on pp.profile_id = b.blocked_id
                       where b.blocker_id = target_profile and b.community_id in (select id from sp)), '[]'),
    'reports', coalesce((select jsonb_agg(jsonb_build_object('target_type', r.target_type, 'target_id', r.target_id, 'reason', r.reason,
                         'status', r.status, 'created_at', r.created_at) order by r.created_at, r.id)
                       from public.reports r where r.reporter_id = target_profile and r.community_id in (select id from sp)), '[]'),
    'podcast_feeds', coalesce((select jsonb_agg(jsonb_build_object('podcast', pr.title, 'created_at', f.created_at) order by f.created_at)
                       from public.podcast_feeds f join public.products pr on pr.id = f.product_id
                       where f.profile_id = target_profile and f.product_id in (select id from sp)), '[]'),
    'clubs', coalesce((select jsonb_agg(jsonb_build_object('club', pr.title, 'joined_at', cm.joined_at) order by cm.joined_at)
                       from public.club_members cm join public.products pr on pr.id = cm.club_id
                       where cm.profile_id = target_profile and cm.club_id in (select id from sp)), '[]')
  );
$$;

create or replace function public.erase_member_space(target_space uuid, target_profile uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  remaining boolean;
  products uuid[];
  chans uuid[];
  threads uuid[];
begin
  if exists (select 1 from public.space_members where space_id = target_space and profile_id = target_profile and role = 'owner') then
    raise exception 'owner cannot leave the space' using errcode = 'P0001';
  end if;

  products := array(select public.space_product_ids(target_space));
  chans := array(select c.id from public.channels c where c.community_id = any(products));
  threads := array(select t.id from public.dm_threads t
                   where t.community_id = any(products) and target_profile in (t.a_id, t.b_id));

  delete from public.posts where author_id = target_profile and channel_id = any(chans);
  delete from public.comments where space_id = target_space and author_id = target_profile;
  delete from public.reactions r where r.profile_id = target_profile and (
    (r.target_type = 'post' and r.target_id in (select p.id from public.posts p where p.channel_id = any(chans)))
    or (r.target_type = 'comment' and r.target_id in (select c.id from public.comments c where c.space_id = target_space)));
  delete from public.messages where author_id = target_profile and channel_id = any(chans);
  delete from public.dm_threads where id = any(threads);
  delete from public.channel_members where profile_id = target_profile and channel_id = any(chans);
  delete from public.channel_moderators where profile_id = target_profile and channel_id = any(chans);
  delete from public.blocks where community_id = any(products) and target_profile in (blocker_id, blocked_id);
  delete from public.reports where reporter_id = target_profile and community_id = any(products);
  delete from public.points_ledger where profile_id = target_profile and community_id = any(products);
  delete from public.challenge_entries e using public.challenges ch
    where ch.id = e.challenge_id and e.profile_id = target_profile and ch.community_id = any(products);
  delete from public.meetup_rsvps r using public.meetups mt
    where mt.id = r.meetup_id and r.profile_id = target_profile and mt.community_id = any(products);
  delete from public.space_member_communities where profile_id = target_profile and community_id = any(products);
  delete from public.step_progress where profile_id = target_profile and program_id = any(products);
  delete from public.video_position v using public.parts p, public.steps s
    where p.id = v.part_id and s.id = p.step_id and v.profile_id = target_profile and s.space_id = target_space;
  delete from public.quiz_attempts where profile_id = target_profile and program_id = any(products);
  delete from public.certificates where profile_id = target_profile and program_id = any(products);
  delete from public.podcast_feeds where profile_id = target_profile and product_id = any(products);
  delete from public.coaching_sessions where space_id = target_space and client_id = target_profile;
  delete from public.grants where profile_id = target_profile and product_id = any(products);
  delete from public.club_members where profile_id = target_profile and club_id = any(products);
  delete from public.notifications where space_id = target_space and target_profile in (recipient_id, actor_id);
  delete from public.push_subscriptions where space_id = target_space and profile_id = target_profile;
  delete from public.claim_tokens where space_id = target_space and profile_id = target_profile;
  delete from public.contacts where space_id = target_space and profile_id = target_profile;
  update public.orders set profile_id = null where space_id = target_space and profile_id = target_profile;
  update public.subscriptions set profile_id = null where space_id = target_space and profile_id = target_profile;
  delete from public.space_members where space_id = target_space and profile_id = target_profile;
  delete from public.space_profiles where space_id = target_space and profile_id = target_profile;

  remaining := exists (select 1 from public.space_profiles where profile_id = target_profile)
    or exists (select 1 from public.space_members where profile_id = target_profile)
    or exists (select 1 from public.grants where profile_id = target_profile)
    or exists (select 1 from public.club_members where profile_id = target_profile);

  return jsonb_build_object('last_space', not remaining);
end;
$$;
