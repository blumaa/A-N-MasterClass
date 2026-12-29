-- Paid clubs (G44): sold club joins through a grant only, and the membership counts while the grant does.
begin;
select plan(32);
select tests.one_organization();

create temp table c as select
  '58000000-0000-4000-8000-000000000001'::uuid as sp,
  '58a00000-0000-4000-8000-000000000001'::uuid as club,
  '58a00000-0000-4000-8000-000000000002'::uuid as draft_club,
  '58c00000-0000-4000-8000-000000000001'::uuid as offer;
grant select on c to authenticated, anon;

do $$
declare
  x c%rowtype;
  who text;
begin
  select * into x from c;
  foreach who in array array['pc_owner', 'pc_assist', 'pc_early', 'pc_buyer', 'pc_ben', 'pc_other'] loop
    perform tests.create_supabase_user(who);
  end loop;
  insert into public.spaces (id, slug, name, status, library_on) values (x.sp, 'pc-a', 'A', 'live', true);
  insert into public.space_members values
    (x.sp, tests.get_supabase_uid('pc_owner'), 'owner', now()),
    (x.sp, tests.get_supabase_uid('pc_assist'), 'assistant', now());
  insert into public.products (id, space_id, kind, slug, title, status) values
    (x.club, x.sp, 'club', 'books', 'Books', 'published'),
    (x.draft_club, x.sp, 'club', 'films', 'Films', 'draft');
  insert into public.offers (id, space_id, slug, title, price_cents, currency, status)
    values (x.offer, x.sp, 'pc-o', 'O', 1000, 'EUR', 'draft');
end $$;
create temp table chan as select ch.id from public.channels ch join public.access_groups a on a.id = ch.access_group_id
  where a.club_id = (select club from c);
grant select on chan to authenticated, anon;

select lives_ok($$ insert into public.offer_products (offer_id, product_id) select offer, club from c $$, 'an offer may hold a club');
select throws_ok($$ insert into public.offer_products (offer_id, product_id)
  select c.offer, p.id from c, public.products p where p.kind = 'community' limit 1 $$, '23514', null, 'still no community');

-- Free while the offer is a draft
select tests.authenticate_as('pc_early');
select lives_ok($$ insert into public.club_members (club_id, profile_id) select club, auth.uid() from c $$, 'offer not published: free join');
reset role;
update public.offers set status = 'published' where id = (select offer from c);

-- Sold
select tests.authenticate_as('pc_ben');
select throws_ok($$ insert into public.club_members (club_id, profile_id) select club, auth.uid() from c $$, '42501', null, 'sold: no free join');
select throws_ok($$ insert into public.club_members (club_id, profile_id, by_grant) select club, auth.uid(), true from c $$,
  '42501', null, 'by_grant is not theirs to write');
select throws_ok($$ select public.in_club((select club from c), auth.uid()) $$, '42501', null, 'in_club is internal');
select throws_ok($$ select public.drop_ended_club_members() $$, '42501', null, 'cleanup is for the server');
select tests.authenticate_as('pc_early');
select ok(public.can_read_channel((select id from chan)), 'free member stays a member after the club got a price');

-- Bought
reset role;
insert into public.grants (product_id, profile_id, source, expires_at)
  select club, tests.get_supabase_uid('pc_buyer'), 'purchase', now() + interval '30 days' from c;
insert into public.grants (product_id, profile_id, source)
  select club, tests.get_supabase_uid('pc_early'), 'manual' from c;
select results_eq($$ select by_grant from public.club_members where profile_id = tests.get_supabase_uid('pc_early') $$,
  $$ values (false) $$, 'a grant does not turn a free member into a paid one');
select tests.authenticate_as('pc_buyer');
select ok(public.can_read_channel((select id from chan)), 'bought: group open');
select ok(public.can_read_library((select sp from c)), 'bought: library open');
select is((select count(*)::int from public.active_club_members), 1, 'buyer reads the own row');
select lives_ok($$ insert into public.club_members (club_id, profile_id) select club, auth.uid() from c
  on conflict (club_id, profile_id) do nothing $$, 'joining again is harmless');
update public.club_members set email_reminders = false where profile_id = auth.uid();
select tests.authenticate_as('pc_assist');
select is((select count(*)::int from public.active_club_members), 2, 'an assistant sees paid members too');
select tests.authenticate_as('pc_other');
select ok(not public.club_row_counts((select club from c), tests.get_supabase_uid('pc_buyer')), 'strangers learn nothing about a buyer');

-- Leaves while paying: a renewal does not pull them back, joining again works
select tests.authenticate_as('pc_buyer');
delete from public.club_members where profile_id = auth.uid();
reset role;
update public.grants set expires_at = now() + interval '60 days' where profile_id = tests.get_supabase_uid('pc_buyer');
select is_empty($$ select 1 from public.club_members where profile_id = tests.get_supabase_uid('pc_buyer') $$, 'renewal keeps them out');
select tests.authenticate_as('pc_buyer');
select lives_ok($$ insert into public.club_members (club_id, profile_id) select club, auth.uid() from c $$, 'holder of a grant joins again');
update public.club_members set email_reminders = false where profile_id = auth.uid();

-- Ends
reset role;
update public.grants set expires_at = now() - interval '1 minute' where profile_id = tests.get_supabase_uid('pc_buyer');
select tests.authenticate_as('pc_buyer');
select ok(not public.can_read_channel((select id from chan)), 'ended: group closed');
select ok(not public.can_read_library((select sp from c)), 'ended: library closed');
select is_empty($$ select 1 from public.active_club_members $$, 'ended: not a member');
reset role;
select is((select count(*)::int from public.club_members where profile_id = tests.get_supabase_uid('pc_buyer')), 1, 'row waits for the daily job');

-- Renewed late, then access given anew: same row, choices kept
update public.grants set expires_at = now() + interval '1 day' where profile_id = tests.get_supabase_uid('pc_buyer');
update public.grants set status = 'revoked' where profile_id = tests.get_supabase_uid('pc_buyer');
insert into public.grants (product_id, profile_id, source) select club, tests.get_supabase_uid('pc_buyer'), 'manual' from c;
select results_eq($$ select email_reminders from public.active_club_members where profile_id = tests.get_supabase_uid('pc_buyer') $$,
  $$ values (false) $$, 'new access keeps the email choices');

-- Ended, club free again
update public.grants set status = 'revoked' where profile_id = tests.get_supabase_uid('pc_buyer');
update public.offers set status = 'draft' where id = (select offer from c);
select tests.authenticate_as('pc_buyer');
select lives_ok($$ insert into public.club_members (club_id, profile_id) select club, auth.uid() from c
  on conflict (club_id, profile_id) do nothing $$, 'free again: join');
select is((select count(*)::int from public.active_club_members), 1, 'the ended row does not block it');
reset role;

-- Unpublished club: a purchase goes through, access opens with the club
select lives_ok($$ insert into public.grants (product_id, profile_id, source)
  select draft_club, tests.get_supabase_uid('pc_ben'), 'purchase' from c $$, 'grant for a draft club');
select ok(not public.in_club((select draft_club from c), tests.get_supabase_uid('pc_ben')), 'draft stays closed');

-- Daily job
update public.grants set status = 'revoked' where profile_id = tests.get_supabase_uid('pc_ben');
select cmp_ok(public.drop_ended_club_members(), '>=', 1, 'ended memberships dropped');
select results_eq($$ select count(*)::int from public.club_members where club_id in (select club from c union select draft_club from c) $$,
  $$ values (2) $$, 'the others stay');

-- Delete: not while sold or held
select throws_ok($$ delete from public.products where id = (select club from c) $$, '23514', 'club in use', 'in an offer: not deleted');
delete from public.offer_products where offer_id = (select offer from c);
insert into public.grants (product_id, profile_id, source) select club, tests.get_supabase_uid('pc_other'), 'manual' from c;
select throws_ok($$ delete from public.products where id = (select club from c) $$, '23514', 'club in use', 'held: not deleted');
update public.grants set status = 'revoked' where product_id = (select club from c);
select lives_ok($$ delete from public.products where id = (select club from c) $$, 'unused: deleted');
insert into public.grants (product_id, profile_id, source) select draft_club, tests.get_supabase_uid('pc_other'), 'manual' from c;
select lives_ok($$ delete from public.spaces where id = (select sp from c) $$, 'a whole space still goes');

select * from finish(true);
rollback;
