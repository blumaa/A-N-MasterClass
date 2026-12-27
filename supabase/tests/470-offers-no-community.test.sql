-- G29: communities come free with any purchase in the space, so offers never carry one.
begin;
select plan(3);
select tests.one_organization();

insert into public.spaces (id, slug, name) values ('47047047-4704-4704-8704-470470470470', 'onc-space', 'ONC');
insert into public.products (id, space_id, kind, slug, title, status) values
  ('47047047-4704-4704-8704-470470470471', '47047047-4704-4704-8704-470470470470', 'community', 'onc-c', 'C', 'published'),
  ('47047047-4704-4704-8704-470470470472', '47047047-4704-4704-8704-470470470470', 'program', 'onc-p', 'P', 'published');
insert into public.offers (id, space_id, slug, title, price_cents, currency) values
  ('47047047-4704-4704-8704-470470470473', '47047047-4704-4704-8704-470470470470', 'onc-o', 'O', 100, 'EUR');

select throws_ok($$ insert into public.offer_products (offer_id, product_id)
  values ('47047047-4704-4704-8704-470470470473', '47047047-4704-4704-8704-470470470471') $$,
  '23514', 'communities are not sold in offers', 'offer refuses a community');
select lives_ok($$ insert into public.offer_products (offer_id, product_id)
  values ('47047047-4704-4704-8704-470470470473', '47047047-4704-4704-8704-470470470472') $$, 'offer takes a program');
select is((select count(*)::int from public.offer_products op join public.products p on p.id = op.product_id
  where p.kind = 'community'), 0, 'no offer carries a community');

select * from finish(true);
rollback;
