-- G29: communities come free with any purchase in the space, so offers never carry one.
-- Existing grants stay (holders are members anyway via any grant).

delete from public.offer_products op
  using public.products p
  where p.id = op.product_id and p.kind = 'community';

-- An offer left with nothing to sell goes back to draft (fiddle front-porch-monthly).
update public.offers o set status = 'draft'
  where o.status = 'published'
    and not exists (select 1 from public.offer_products op where op.offer_id = o.id);

create function public.offer_products_not_community() returns trigger
language plpgsql set search_path = '' as $$
begin
  if exists (select 1 from public.products p where p.id = new.product_id and p.kind = 'community') then
    raise exception 'communities are not sold in offers' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger offer_products_not_community
  before insert or update on public.offer_products
  for each row execute function public.offer_products_not_community();
