-- Paid clubs (G44). A club in a published offer is sold: buying joins you, access ends with the grant.
-- by_grant = joined through a grant; such a row counts only while a grant for the club is active.
-- Free members stay free members when the club gets a price later.
alter table public.club_members add column by_grant boolean not null default false;

-- Clients say who and which club; how they joined is decided below.
revoke insert on public.club_members from anon, authenticated;
grant insert (club_id, profile_id) on public.club_members to authenticated;

create function public.club_is_sold(target_club uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.offer_products op join public.offers o on o.id = op.offer_id
    where op.product_id = target_club and o.status = 'published');
$$;
revoke execute on function public.club_is_sold(uuid) from public, anon;
grant execute on function public.club_is_sold(uuid) to authenticated, service_role;

-- Internal: any person. Clients use club_row_counts.
create function public.holds_product(target_product uuid, who uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.grants g
    where g.product_id = target_product and g.profile_id = who and g.status = 'active'
      and (g.expires_at is null or g.expires_at > now()));
$$;
revoke execute on function public.holds_product(uuid, uuid) from public, anon, authenticated;

create function public.in_club(target_club uuid, who uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.club_members m join public.products p on p.id = m.club_id
    where m.club_id = target_club and m.profile_id = who and p.kind = 'club' and p.status = 'published'
      and (not m.by_grant or public.holds_product(m.club_id, m.profile_id)));
$$;
revoke execute on function public.in_club(uuid, uuid) from public, anon, authenticated;

-- Staff with products.edit may not read other people's grants, so the view asks this. Answers only
-- about oneself and, for staff, about their clubs.
create function public.club_row_counts(target_club uuid, who uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select (auth.uid() is null or who = auth.uid()
      or public.has_capability(public.product_space(target_club), 'products.edit'))
    and public.holds_product(target_club, who);
$$;
revoke execute on function public.club_row_counts(uuid, uuid) from public, anon;
grant execute on function public.club_row_counts(uuid, uuid) to authenticated, service_role;

-- Members whose access has not ended. The app reads members here, never from the table.
create view public.active_club_members with (security_invoker = true) as
  select m.club_id, m.profile_id, m.joined_at, m.email_reminders, m.email_messages, m.by_grant
  from public.club_members m
  where not m.by_grant or public.club_row_counts(m.club_id, m.profile_id);
revoke all on public.active_club_members from anon, authenticated;
grant select on public.active_club_members to authenticated, service_role;

-- Sold club: only with an active grant.
drop policy club_members_join on public.club_members;
create policy club_members_join on public.club_members for insert to authenticated
  with check (profile_id = auth.uid()
    and (not public.club_is_sold(club_id) or public.club_row_counts(club_id, profile_id)));

-- by_grant already true = from a purchase, which must also work while the club is unpublished.
create or replace function public.club_members_published() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.products p
    where p.id = new.club_id and p.kind = 'club' and (new.by_grant or p.status = 'published')) then
    raise exception 'not a published club' using errcode = '23514';
  end if;
  new.by_grant := new.by_grant or public.club_is_sold(new.club_id);
  -- An ended paid membership must not block a new join.
  if not new.by_grant then
    delete from public.club_members m
      where m.club_id = new.club_id and m.profile_id = new.profile_id and m.by_grant
        and not public.holds_product(m.club_id, m.profile_id);
  end if;
  return new;
end;
$$;

-- Bought, given by staff, or renewed after it had ended: member. A renewal in time changes nothing,
-- so someone who left while still paying stays out.
create function public.grants_join_club() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status <> 'active' or new.expires_at <= now() then
    return null;
  end if;
  if tg_op = 'UPDATE' and old.status = 'active' and (old.expires_at is null or old.expires_at > now()) then
    return null;
  end if;
  insert into public.club_members (club_id, profile_id, by_grant)
    select p.id, new.profile_id, true from public.products p where p.id = new.product_id and p.kind = 'club'
    on conflict do nothing;
  return null;
end;
$$;
revoke execute on function public.grants_join_club() from public, anon, authenticated;
create trigger grants_join_club after insert or update of status, expires_at on public.grants
  for each row execute function public.grants_join_club();

-- Daily job: ended memberships go, and their coming RSVPs with them (club_members_left).
-- Not at the moment a grant ends: access given anew replaces the old grant and must keep the row.
create function public.drop_ended_club_members() returns integer
language plpgsql security definer set search_path = '' as $$
declare
  dropped integer;
begin
  delete from public.club_members m where m.by_grant and not public.holds_product(m.club_id, m.profile_id);
  get diagnostics dropped = row_count;
  return dropped;
end;
$$;
revoke execute on function public.drop_ended_club_members() from public, anon, authenticated;
grant execute on function public.drop_ended_club_members() to service_role;

-- Deleting a club deletes its offer lines and grants, while a subscription would go on charging.
-- Not when the whole space goes (its row is already gone then).
create function public.club_delete_unused() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.kind = 'club' and exists (select 1 from public.spaces s where s.id = old.space_id) and (
    exists (select 1 from public.offer_products op where op.product_id = old.id)
    or exists (select 1 from public.grants g where g.product_id = old.id and g.status = 'active'
      and (g.expires_at is null or g.expires_at > now()))) then
    raise exception 'club in use' using errcode = '23514';
  end if;
  return old;
end;
$$;
revoke execute on function public.club_delete_unused() from public, anon, authenticated;
create trigger products_club_delete_unused before delete on public.products
  for each row execute function public.club_delete_unused();

-- Clubs may be sold now; communities still not.
create or replace function public.offer_products_not_community() returns trigger
language plpgsql set search_path = '' as $$
begin
  if exists (select 1 from public.products p where p.id = new.product_id and p.kind = 'community') then
    raise exception 'communities are not sold in offers' using errcode = '23514';
  end if;
  return new;
end;
$$;

-- Same bodies as 20261224000000 and 20261225010000, club membership through in_club.
create or replace function public.member_groups_of(target_community uuid, who uuid) returns setof uuid
language sql stable security definer set search_path = '' as $$
  select public.default_group(target_community) where public.in_community_of(target_community, who)
  union
  select g.access_group_id
  from public.grants g join public.products p on p.id = g.product_id
  where p.id = target_community and p.kind = 'community' and p.status = 'published'
    and g.access_group_id is not null and g.profile_id = who and g.status = 'active'
    and (g.expires_at is null or g.expires_at > now())
  union
  select a.id from public.access_groups a
  where a.community_id = target_community and a.space_id is not null and a.club_id is null
    and public.in_space_of(a.space_id, who)
  union
  select a.id from public.access_groups a
  where a.community_id = target_community and a.club_id is not null and (
    exists (select 1 from public.space_members m where m.space_id = a.space_id and m.profile_id = who)
    or public.in_club(a.club_id, who));
$$;

create or replace function public.can_read_library(target_space uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.spaces s where s.id = target_space and s.library_on and s.status = 'live')
    and (public.in_space_of(target_space, (select auth.uid()))
      or exists (select 1 from public.products p
        where p.space_id = target_space and p.kind = 'club' and public.in_club(p.id, (select auth.uid()))));
$$;
