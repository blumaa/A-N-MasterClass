-- Closing an organization (G50): 90 days of access, nothing new, then gone for good. The other organization keeps every row.
begin;
select no_plan();

do $$
declare n text;
begin
  foreach n in array array['cl-root', 'cl-ann', 'cl-mem', 'cl-sub', 'cl-new', 'cl-cat'] loop
    perform tests.create_supabase_user(n, n || '@sqltest.dev');
  end loop;
  update public.profiles set is_platform_admin = true where id = tests.get_supabase_uid('cl-root');
end $$;
select tests.authenticate_as('cl-root');
select public.create_organization('cl-o', 'Org O');
select public.create_organization('cl-p', 'Org P');
reset role;
create temp table t as select
  (select id from public.spaces where slug = 'cl-o') as o, (select id from public.spaces where slug = 'cl-p') as p,
  '62062062-6206-4206-8206-62062062000a'::uuid as sa, '62062062-6206-4206-8206-62062062000c'::uuid as sc,
  tests.get_supabase_uid('cl-root') as root, tests.get_supabase_uid('cl-ann') as ann, tests.get_supabase_uid('cl-mem') as mem,
  tests.get_supabase_uid('cl-sub') as sub, tests.get_supabase_uid('cl-new') as newcomer, tests.get_supabase_uid('cl-cat') as cat;
grant select on t to public;
-- Space A starts in P and moves to O: its club group stays behind in P.
insert into public.spaces (id, slug, name, status, organization_id)
  select sa, 'cl-a', 'Space A', 'live', p from t union all select sc, 'cl-c', 'Space C', 'live', p from t;

-- The same full set of rows for both spaces.
create function pg_temp.fill(sp uuid, admin_id uuid, member uuid, subscriber uuid, pre text) returns void language plpgsql as $$
declare
  org uuid := public.space_organization(sp);
  community uuid := public.organization_community(org);
  prog uuid := gen_random_uuid(); club uuid := gen_random_uuid(); off uuid := gen_random_uuid(); cou uuid := gen_random_uuid();
  l1 uuid := gen_random_uuid(); l2 uuid := gen_random_uuid(); s1 uuid := gen_random_uuid(); r1 uuid := gen_random_uuid();
  ord uuid := gen_random_uuid(); subs uuid := gen_random_uuid(); th uuid := gen_random_uuid(); grp uuid;
begin
  insert into public.person_profiles (organization_id, profile_id, display_name)
    select org, x, pre from unnest(array[admin_id, member, subscriber]) x on conflict do nothing;
  insert into public.space_profiles (space_id, profile_id) select sp, x from unnest(array[admin_id, member, subscriber]) x;
  insert into public.space_members (space_id, profile_id, role) values (sp, admin_id, 'owner');
  insert into public.products (id, space_id, kind, slug, title, status) values
    (prog, sp, 'program', pre || '-prog', pre, 'published'), (club, sp, 'club', pre || '-club', pre || ' club', 'published');
  insert into public.lessons (id, space_id, title, status) values (l1, sp, 'One', 'published'), (l2, sp, 'Two', 'published');
  insert into public.steps (id, space_id, title, status) values (s1, sp, 'Step', 'published');
  insert into public.resources (id, space_id, kind, title, file_path) values (r1, sp, 'document', 'Handout', sp || '/library/h.pdf');
  insert into public.lesson_steps (lesson_id, step_id, position) values (l1, s1, 0);
  insert into public.parts (step_id, resource_id, position) values (s1, r1, 0);
  insert into public.program_lessons (program_id, lesson_id, position, unlock_after_step_id) values (prog, l1, 0, null), (prog, l2, 1, s1);
  insert into public.offers (id, space_id, slug, title, price_cents, currency, status) values (off, sp, pre || '-o', 'O', 1000, 'EUR', 'draft');
  insert into public.offer_products (offer_id, product_id) values (off, prog), (off, club);
  insert into public.coupons (id, space_id, code, percent_off) values (cou, sp, upper(pre) || '10', 10);
  insert into public.orders (id, space_id, offer_id, profile_id, email, provider, provider_order_id, amount_cents, currency, livemode,
      waiver_version, waiver_accepted_at, coupon_id, discount_cents, status, paid_at)
    values (ord, sp, off, member, 'cl-mem@sqltest.dev', 'fake', pre || '-ord', 900, 'EUR', false, 'v1', now(), cou, 100, 'paid', now());
  insert into public.subscriptions (id, space_id, offer_id, profile_id, email, kind, provider, provider_subscription_id, amount_cents, currency,
      billing_interval, livemode, waiver_version, waiver_accepted_at, status)
    values (subs, sp, off, subscriber, 'cl-sub@sqltest.dev', 'subscription', 'fake', pre || '-sub', 1000, 'EUR', 'month', false, 'v1', now(), 'active');
  insert into public.subscription_payments (subscription_id, space_id, provider, sale_id, amount_cents, currency, livemode, paid_at)
    values (subs, sp, 'fake', pre || '-sale', 1000, 'EUR', false, now());
  insert into public.grants (product_id, profile_id, source, order_id) values (prog, member, 'purchase', ord), (club, member, 'purchase', ord);
  insert into public.grants (product_id, profile_id, source, subscription_id, expires_at) values (prog, subscriber, 'purchase', subs, now() + interval '30 days');
  insert into public.club_members (club_id, profile_id, by_grant) values (club, subscriber, false) on conflict do nothing;
  select a.id into grp from public.access_groups a where a.club_id = club;
  insert into public.posts (channel_id, author_id, body) select c.id, member, pre || ' post' from public.channels c where c.access_group_id = grp;
  insert into public.meetups (community_id, access_group_id, title, location, starts_at, ends_at)
    values (community, grp, 'Jam', 'https://zoom.us/j/1', now(), now() + interval '1 hour');
  insert into public.challenges (community_id, access_group_id, title, starts_at, ends_at) values (community, grp, 'Dare', now(), now() + interval '1 day');
  insert into public.dm_threads (id, community_id, a_id, b_id) values (th, community, least(admin_id, member), greatest(admin_id, member));
  insert into public.messages (thread_id, author_id, body) values (th, member, 'private');
end $$;
select pg_temp.fill(sa, ann, mem, sub, 'cla'), pg_temp.fill(sc, cat, mem, sub, 'clc') from t;
update public.spaces set organization_id = (select o from t) where id = (select sa from t);

create temp table club as select p.id from public.products p join t on p.space_id = t.sa where p.kind = 'club';
grant select on club to public;

-- Every row that can be counted per space, for "the other organization lost nothing".
create function pg_temp.rows_of(orgs uuid[]) returns table (what text, n bigint) language plpgsql as $$
declare
  members uuid[] := array(select s.id from public.spaces s where s.organization_id = any (orgs));
  c record;
begin
  for c in select a.attrelid::regclass::text as tbl, a.attname::text as col from pg_attribute a join pg_class k on k.oid = a.attrelid
    where k.relkind = 'r' and k.relnamespace = 'public'::regnamespace and a.attname in ('space_id', 'organization_id') and not a.attisdropped loop
    what := c.tbl || '.' || c.col;
    execute format('select count(*) from public.%I where %I = any ($1)', c.tbl, c.col) into n using members;
    return next;
  end loop;
end $$;
create temp table before_p as select * from pg_temp.rows_of(array[(select p from t)]);
create temp table all_before as select
  (select count(*) from public.posts) as posts, (select count(*) from public.messages) as messages, (select count(*) from public.grants) as grants,
  (select count(*) from auth.users) as logins;

-- Who may close.
select tests.authenticate_as('cl-ann');
select throws_ok($$ select public.close_organization((select o from t)) $$, '42501', 'platform admin required', 'an admin cannot close it');
select throws_ok($$ insert into public.organization_closing (organization_id) select o from t $$, '42501', null, 'nor by hand');
select throws_ok($$ select public.delete_organization((select o from t)) $$, '42501', 'platform admin required', 'nor delete it');
select throws_ok($$ select * from public.claim_closing_notices((select o from t), 5) $$, '42501', null, 'the mail list is not for people');
reset role;
select is((select count(*) from public.claim_closing_notices((select o from t), 5)), 0::bigint, 'nobody to tell while it is open');

select tests.authenticate_as('cl-root');
select throws_ok($$ select public.close_organization((select sa from t)) $$, '23514', 'not an organization', 'a space is not closed this way');
select throws_ok($$ select public.delete_organization((select o from t)) $$, '23514', 'members still have access', 'open: no deleting');
select lives_ok($$ select public.close_organization((select o from t)) $$, 'the platform owner closes it');
select throws_ok($$ select public.close_organization((select o from t)) $$, '23514', 'the organization is closed', 'only once: the end date never moves');
select throws_ok($$ select public.delete_organization((select o from t)) $$, '23514', 'members still have access', 'not before the 90 days');
reset role;
select ok((select access_until = closed_at + interval '90 days' from public.organization_closing), '90 days');
select is((select count(*) from public.change_log l join t on l.organization_id = t.o where l.what in ('organization_closing', 'grants')), 1::bigint, 'one line in the history');

-- Access until the end date, no longer; also what was paid until next month.
select is((select count(*) from public.grants g join public.products p on p.id = g.product_id join t on p.space_id = t.sa
  join public.organization_closing c on c.organization_id = t.o where g.expires_at = c.access_until), 3::bigint, 'every access ends on the date');
select is((select count(*) from public.grants g join public.products p on p.id = g.product_id join t on p.space_id = t.sc
  where g.expires_at is null), 2::bigint, 'the other organization: no end');
insert into public.grants (product_id, profile_id, source) select club.id, t.newcomer, 'manual' from club, t;
select is((select g.expires_at from public.grants g, t where g.profile_id = t.newcomer), (select access_until from public.organization_closing), 'late access ends then too');
select ok(public.in_organization_of(o, mem) and public.in_club((select id from club), sub), 'members are still in') from t;

-- Nothing new.
select tests.authenticate_as('cl-new');
select throws_ok($$ insert into public.person_profiles (organization_id, profile_id, display_name) select o, newcomer, 'New' from t $$,
  '23514', 'the organization is closed', 'nobody joins');
select lives_ok($$ insert into public.person_profiles (organization_id, profile_id, display_name) select p, newcomer, 'New' from t $$, 'the other one is open');
reset role;
delete from public.person_profiles where profile_id = (select newcomer from t);
select tests.authenticate_as('cl-mem');
select lives_ok($$ insert into public.person_profiles (organization_id, profile_id, display_name) select o, mem, 'Mem' from t
  on conflict (organization_id, profile_id) do update set display_name = excluded.display_name $$, 'a member still changes their name');
select is((select access_until > now() from public.organization_closing), true, 'and reads the end date');
select tests.authenticate_as('cl-root');
select throws_ok($$ insert into public.spaces (slug, name, organization_id) select 'cl-n', 'N', o from t $$, '23514', 'the organization is closed', 'no new space');
select throws_ok($$ update public.spaces set organization_id = (select o from t) where id = (select sc from t) $$, '23514', 'the organization is closed', 'no space moves in');
select throws_ok($$ update public.spaces set organization_id = (select p from t) where id = (select sa from t) $$, '23514', 'the organization is closed', 'none moves out');
select lives_ok($$ update public.spaces set name = 'Space A2' where id = (select sa from t) $$, 'other changes are fine');
reset role;

-- Telling people: each once, never the other organization.
create temp table told as select * from public.claim_closing_notices((select o from t), 2);
select is((select count(*) from told), 2::bigint, 'told in parts');
insert into told select * from public.claim_closing_notices((select o from t), 50);
select results_eq($$ select email from told order by email $$, $$ values ('cl-ann@sqltest.dev'), ('cl-mem@sqltest.dev'), ('cl-sub@sqltest.dev') $$, 'everyone once');
select is((select count(*) from public.person_profiles pp join t on pp.organization_id = t.p where closing_told_at is not null), 0::bigint, 'not the other organization');

-- After the end date.
update public.organization_closing set closed_at = now() - interval '91 days', access_until = now() - interval '1 day';
select ok(not public.in_organization_of(o, mem) and not public.in_club((select id from club), sub), 'members are out') from t;
select ok(public.in_organization_of(p, mem), 'but not of the other organization') from t;
select tests.authenticate_as('cl-root');
select throws_ok($$ select public.delete_organization((select o from t)) $$, '23514', 'subscriptions still running', 'never while someone is still charged');
reset role;
update public.subscriptions set status = 'cancelled' where space_id = (select sa from t);
create temp table org_ids as select array_agg(id) as ids from public.spaces where organization_id = (select o from t);
create temp table their_products as select id from public.products where space_id = any ((select ids from org_ids)::uuid[]);
select tests.authenticate_as('cl-root');
select lives_ok($$ select public.delete_organization((select o from t)) $$, 'gone for good');
reset role;

select is((select count(*) from public.spaces where id = any ((select ids from org_ids)::uuid[])), 0::bigint, 'no space left');
select is((select count(*) from public.products where id in (select id from their_products))
  + (select count(*) from public.lessons where space_id = (select sa from t)) + (select count(*) from public.resources where space_id = (select sa from t))
  + (select count(*) from public.orders where space_id = (select sa from t)) + (select count(*) from public.person_profiles where organization_id = (select o from t)), 0::bigint, 'nothing of it left');
select is((select count(*) from public.storage_trash where path = (select sa || '/library/h.pdf' from t)), 1::bigint, 'its files are up for removal');
select results_eq($$ select what, n from pg_temp.rows_of(array[(select p from t)]) where what not like 'change_log%' order by what $$,
  $$ select what, n from before_p where what not like 'change_log%' order by what $$, 'the other organization has every row');
-- A left-behind post was written in P: it stays there.
select is((select count(*) from public.posts), (select posts from all_before), 'every post in the other community is still there');
select is((select count(*) from public.messages), (select messages from all_before), 'and its messages');
select is((select count(*) from auth.users), (select logins from all_before), 'logins stay');
select * from finish(true);
rollback;
