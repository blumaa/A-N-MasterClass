-- Each organization sends from its own mailbox (G49). Password in Vault. Emailed one-time links.

create table public.organization_mail (
  organization_id uuid primary key references public.spaces (id) on delete cascade,
  -- Public name, never a bare number address; the two ports mail servers take signed-in mail on.
  host text not null check (host ~ '^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$'),
  port integer not null check (port in (465, 587)),
  -- Sender and user name in one.
  address text not null check (address ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  secret_id uuid,
  updated_at timestamptz not null default now()
);
alter table public.organization_mail enable row level security;
revoke insert, update, delete on public.organization_mail from anon, authenticated;
create policy organization_mail_read on public.organization_mail for select using (
  public.has_capability(organization_id, 'settings.manage'));

create function public.mail_connected(target_space uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.organization_mail m
    where m.organization_id = public.space_organization(target_space) and m.secret_id is not null);
$$;

-- Null password = keep the one stored.
create function public.save_organization_mail(target_organization uuid, mail_host text, mail_port integer, mail_address text, mail_password text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  existing uuid;
  known boolean;
  same_mailbox boolean;
begin
  if not public.has_capability(target_organization, 'settings.manage') then
    raise exception 'admin of the organization required' using errcode = '42501';
  end if;
  if not public.is_hub_space(target_organization) then
    raise exception 'not an organization' using errcode = '23514';
  end if;
  select m.secret_id, m.host = mail_host and m.address = mail_address into existing, same_mailbox
    from public.organization_mail m where m.organization_id = target_organization for update;
  known := found;
  -- A kept password never goes to another server: whoever changes it could read it there.
  if mail_password is null and (existing is null or not same_mailbox) then
    raise exception 'a mailbox needs its password' using errcode = '23514';
  end if;
  insert into public.organization_mail (organization_id, host, port, address)
  values (target_organization, mail_host, mail_port, mail_address)
  on conflict (organization_id) do update
    set host = excluded.host, port = excluded.port, address = excluded.address, updated_at = now();
  if existing is null then
    update public.organization_mail
      set secret_id = vault.create_secret(mail_password, 'mail:' || target_organization)
      where organization_id = target_organization;
  elsif mail_password is not null then
    perform vault.update_secret(existing, mail_password);
  end if;
  perform public.write_change(target_organization, case when known then 'changed' else 'added' end, 'organization_mail', mail_address, '[]');
end;
$$;

create function public.organization_mail_secret(target_organization uuid) returns text
language sql stable security definer set search_path = '' as $$
  select s.decrypted_secret from public.organization_mail m
  join vault.decrypted_secrets s on s.id = m.secret_id
  where m.organization_id = target_organization;
$$;

create function public.organization_mail_cleanup() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.secret_id is not null then
    delete from vault.secrets where id = old.secret_id;
  end if;
  return old;
end;
$$;
create trigger organization_mail_cleanup after delete on public.organization_mail
  for each row execute function public.organization_mail_cleanup();

-- Opening a space needs a web address and a connected mailbox.
create or replace function public.spaces_admin_limits() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or public.is_platform_admin() then
    return new;
  end if;
  if new.id is distinct from old.id or new.slug is distinct from old.slug or new.is_test is distinct from old.is_test
    or (public.is_hub_space(old.id) and new.status is distinct from old.status) then
    raise exception 'platform admin required' using errcode = '42501';
  end if;
  if new.status is distinct from old.status then
    if new.status = 'draft' then
      raise exception 'an opened space is hidden, not a draft' using errcode = '23514';
    end if;
    if new.status = 'live' and not public.has_address(new.id) then
      raise exception 'the space has no web address yet' using errcode = '23514';
    end if;
    if new.status = 'live' and not public.mail_connected(new.id) then
      raise exception 'the organization has no mailbox yet' using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;

-- When a link went out by email: a second request soon after sends nothing.
alter table public.claim_tokens add column emailed_at timestamptz;

revoke execute on function public.save_organization_mail(uuid, text, integer, text, text), public.organization_mail_secret(uuid),
  public.organization_mail_cleanup(), public.mail_connected(uuid) from public, anon, authenticated;
grant execute on function public.save_organization_mail(uuid, text, integer, text, text) to authenticated;
grant execute on function public.organization_mail_secret(uuid) to service_role;
