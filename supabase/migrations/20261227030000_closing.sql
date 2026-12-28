-- Closing an organization (G50): shop stops at once, members keep access 90 days, platform owner then deletes for good.

create table public.organization_closing (
  organization_id uuid primary key references public.spaces (id) on delete cascade,
  closed_at timestamptz not null default now(),
  access_until timestamptz not null default now() + interval '90 days',
  check (access_until > closed_at)
);
alter table public.organization_closing enable row level security;
revoke insert, update, delete on public.organization_closing from anon, authenticated;
-- The closed page tells everyone.
create policy organization_closing_read on public.organization_closing for select using (true);

-- Null = not told yet about the closing.
alter table public.person_profiles add column closing_told_at timestamptz;

create function public.access_ended(target_organization uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.organization_closing c
    where c.organization_id = target_organization and c.access_until <= now());
$$;

create or replace function public.in_organization_of(target_organization uuid, who uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.person_profiles p where p.organization_id = target_organization and p.profile_id = who)
    and not public.access_ended(target_organization);
$$;

create or replace function public.in_club(target_club uuid, who uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.club_members m join public.products p on p.id = m.club_id
    where m.club_id = target_club and m.profile_id = who and p.kind = 'club' and p.status = 'published'
      and (not m.by_grant or public.holds_product(m.club_id, m.profile_id))
      and not public.access_ended(public.space_organization(p.space_id)));
$$;

-- No access past the end date, whoever gives it (late payment, gift).
create function public.grants_closing_cap() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  until timestamptz := (select c.access_until from public.organization_closing c
    where c.organization_id = public.space_organization(public.product_space(new.product_id)));
begin
  if until is not null and (new.expires_at is null or new.expires_at > until) then
    new.expires_at := until;
  end if;
  return new;
end;
$$;
create trigger grants_closing_cap before insert or update on public.grants
  for each row execute function public.grants_closing_cap();

-- In a trigger, so the history gets one line, not one per grant.
create function public.closing_access() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.grants g set expires_at = new.access_until
    from public.products p join public.spaces s on s.id = p.space_id
    where p.id = g.product_id and s.organization_id = new.organization_id and g.status = 'active'
      and (g.expires_at is null or g.expires_at > new.access_until
        -- Paid until now: gets the 90 days too.
        or exists (select 1 from public.subscriptions x where x.id = g.subscription_id and x.status in ('active', 'past_due')));
  return null;
end;
$$;
create trigger organization_closing_access after insert on public.organization_closing
  for each row execute function public.closing_access();

-- Nobody joins a closed organization. An already paid order still goes through (server, no person).
create function public.person_profiles_closed() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and exists (select 1 from public.organization_closing c where c.organization_id = new.organization_id)
    -- Upsert of someone already in fires this too.
    and not exists (select 1 from public.person_profiles p where p.organization_id = new.organization_id and p.profile_id = new.profile_id) then
    raise exception 'the organization is closed' using errcode = '23514';
  end if;
  return new;
end;
$$;
create trigger person_profiles_closed before insert on public.person_profiles
  for each row execute function public.person_profiles_closed();

create function public.spaces_closed() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.organization_id = old.organization_id then
    return new;
  end if;
  if exists (select 1 from public.organization_closing c
    where c.organization_id = new.organization_id or (tg_op = 'UPDATE' and c.organization_id = old.organization_id)) then
    raise exception 'the organization is closed' using errcode = '23514';
  end if;
  return new;
end;
$$;
create trigger spaces_closed before insert or update of organization_id on public.spaces
  for each row execute function public.spaces_closed();

create function public.close_organization(target_organization uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_platform_admin() then
    raise exception 'platform admin required' using errcode = '42501';
  end if;
  if not public.is_hub_space(target_organization) then
    raise exception 'not an organization' using errcode = '23514';
  end if;
  insert into public.organization_closing (organization_id) values (target_organization) on conflict do nothing;
  if not found then
    raise exception 'the organization is closed' using errcode = '23514';
  end if;
  perform public.write_change(target_organization, 'changed', 'organization_closing',
    (select s.name from public.spaces s where s.id = target_organization), '[]');
end;
$$;

-- Marks before sending: two runs at once never write to one person twice.
create function public.claim_closing_notices(target_organization uuid, max_people integer)
returns table (profile_id uuid, email text) language sql security definer set search_path = '' as $$
  with next as (
    select pp.profile_id from public.person_profiles pp
    where pp.organization_id = target_organization and pp.closing_told_at is null
      and exists (select 1 from public.organization_closing c where c.organization_id = target_organization)
    order by pp.created_at, pp.profile_id limit max_people for update skip locked
  ), told as (
    update public.person_profiles pp set closing_told_at = now() from next
    where pp.organization_id = target_organization and pp.profile_id = next.profile_id returning pp.profile_id
  )
  select told.profile_id, p.email from told join public.profiles p on p.id = told.profile_id;
$$;

-- For good. In this order because these rows hold each other: sales, groups, then content, then spaces.
create function public.delete_organization(target_organization uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  members uuid[];
  goods uuid[];
begin
  if not public.is_platform_admin() then
    raise exception 'platform admin required' using errcode = '42501';
  end if;
  if not public.access_ended(target_organization) then
    raise exception 'members still have access' using errcode = '23514';
  end if;
  select array_agg(s.id) into members from public.spaces s where s.organization_id = target_organization;
  if exists (select 1 from public.subscriptions x where x.space_id = any (members) and x.status in ('active', 'past_due')) then
    raise exception 'subscriptions still running' using errcode = '23514';
  end if;
  select coalesce(array_agg(p.id), '{}') into goods from public.products p where p.space_id = any (members);

  -- Posts stay where they were written: a group left behind in another organization becomes that organization's own.
  update public.access_groups a set club_id = null, space_id = null
    where (a.club_id = any (goods) or a.space_id = any (members)) and a.community_id <> all (goods);

  delete from public.grants where product_id = any (goods);
  delete from public.orders where space_id = any (members);
  delete from public.subscriptions where space_id = any (members);
  delete from public.coupons where space_id = any (members);
  delete from public.offers where space_id = any (members);
  delete from public.meetups where community_id = any (goods);
  delete from public.challenges where community_id = any (goods);
  delete from public.channels where community_id = any (goods);
  delete from public.products where id = any (goods);
  delete from public.lessons where space_id = any (members);
  delete from public.steps where space_id = any (members);
  delete from public.resources where space_id = any (members);
  delete from public.spaces where id = any (members) and id <> target_organization;
  delete from public.spaces where id = target_organization;
end;
$$;

revoke execute on function public.grants_closing_cap(), public.closing_access(), public.person_profiles_closed(), public.spaces_closed(),
  public.claim_closing_notices(uuid, integer) from public, anon, authenticated;
revoke execute on function public.close_organization(uuid), public.delete_organization(uuid) from public, anon;
grant execute on function public.close_organization(uuid), public.delete_organization(uuid) to authenticated;
grant execute on function public.claim_closing_notices(uuid, integer) to service_role;
