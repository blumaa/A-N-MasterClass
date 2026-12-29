-- Shared powers (G46-G48).
-- 1. One role "admin": stored as 'owner'. Old role 'admin' goes away.
-- 2. Every admin of a space runs the shared parts of its organization: role 'shared' on the hub, never stored.
--    Another space's groups stay closed.
-- 3. change_log: who changed the shared parts, and what the platform owner changed anywhere.
-- 4. Admins make spaces in their own organization. Going live needs an address. Hidden spaces stay open to buyers.
-- 5. Front page: own text per space, own switch per product.

-- 1. One admin role.
update public.space_members set role = 'owner' where role = 'admin';
delete from public.role_capabilities where role = 'admin';
alter table public.space_members drop constraint space_members_role_check,
  add constraint space_members_role_check check (role in ('owner', 'assistant', 'support'));
alter table public.role_capabilities drop constraint role_capabilities_role_check,
  add constraint role_capabilities_role_check check (role in ('owner', 'shared', 'assistant', 'support'));
insert into public.role_capabilities (role, capability) values
  ('owner', 'community.edit'), ('assistant', 'community.edit'),
  ('shared', 'site.edit'), ('shared', 'branding.manage'), ('shared', 'community.edit'),
  ('shared', 'community.moderate'), ('shared', 'comments.moderate'), ('shared', 'settings.manage');

create or replace function public.add_staff(target_space uuid, staff_email text, staff_role text, staff_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  who uuid;
begin
  if not public.has_capability(target_space, 'staff.manage') then
    raise exception 'staff.manage required' using errcode = '42501';
  end if;
  if staff_role not in ('owner', 'assistant', 'support') then
    raise exception 'staff role must be owner, assistant or support' using errcode = '23514';
  end if;
  select p.id into who from public.profiles p where p.email = lower(staff_email);
  if who is null then
    return null;
  end if;
  insert into public.space_members (space_id, profile_id, role) values (target_space, who, staff_role);
  perform public.add_space_profile(target_space, who, staff_name);
  return who;
end;
$$;

-- An admin manages everyone but themselves, so one admin always stays.
drop policy space_members_insert on public.space_members;
drop policy space_members_update on public.space_members;
drop policy space_members_delete on public.space_members;
create policy space_members_insert on public.space_members for insert
  with check (public.is_platform_admin() or public.has_capability(space_id, 'staff.manage'));
create policy space_members_update on public.space_members for update
  using (public.is_platform_admin() or (profile_id <> auth.uid() and public.has_capability(space_id, 'staff.manage')))
  with check (public.is_platform_admin() or (profile_id <> auth.uid() and public.has_capability(space_id, 'staff.manage')));
create policy space_members_delete on public.space_members for delete
  using (public.is_platform_admin() or (profile_id <> auth.uid() and public.has_capability(space_id, 'staff.manage')));

-- 2. Shared parts of an organization.
create function public.is_organization_admin_of(target_organization uuid, who uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.space_members m join public.spaces s on s.id = m.space_id
    where m.profile_id = who and m.role = 'owner' and s.organization_id = target_organization);
$$;

create function public.is_organization_admin(target_organization uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_organization_admin_of(target_organization, auth.uid());
$$;

create or replace function public.is_hub_moderator_of(target_community uuid, who uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select who is not null
    and public.is_hub_space(public.product_space(target_community))
    and public.is_organization_admin_of(public.product_space(target_community), who);
$$;

create or replace function public.has_capability_of(target_space uuid, cap text, who uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.space_members m
    join public.role_capabilities rc on rc.role = m.role
    where m.space_id = target_space and m.profile_id = who and rc.capability = cap
  ) or (public.is_platform_admin_of(who) and exists (
    select 1 from public.role_capabilities rc where rc.role = 'owner' and rc.capability = cap)
  ) or (public.is_hub_space(target_space)
    and exists (select 1 from public.role_capabilities rc where rc.role = 'shared' and rc.capability = cap)
    and public.is_organization_admin_of(target_space, who));
$$;

create or replace function public.space_role(target_space uuid) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select m.role from public.space_members m where m.space_id = target_space and m.profile_id = auth.uid()),
    case when public.is_platform_admin() then 'owner'
         when public.is_hub_space(target_space) and public.is_organization_admin_of(target_space, auth.uid()) then 'shared' end);
$$;

create or replace function public.reaches_community_of(target_community uuid, who uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.products p
    join public.space_members m on m.space_id = p.space_id and m.profile_id = who
    where p.id = target_community and p.kind = 'community'
      and (m.role = 'owner' or exists (
        select 1 from public.space_member_communities t
        where t.community_id = p.id and t.profile_id = who))
  ) or (public.is_platform_admin_of(who) and exists (
    select 1 from public.products p where p.id = target_community and p.kind = 'community'));
$$;

create or replace function public.community_roster(target_community uuid) returns table (profile_id uuid, role text)
language sql stable security definer set search_path = '' as $$
  with c as (select p.id, p.space_id from public.products p where p.id = target_community and p.kind = 'community'),
  r as (
    select m.profile_id, m.role
    from c join public.space_members m on m.space_id = c.space_id
    where m.role = 'owner' or exists (
      select 1 from public.space_member_communities t
      where t.community_id = c.id and t.profile_id = m.profile_id)
    union all
    select g.profile_id, null
    from c join public.products p on p.space_id = c.space_id
    join public.grants g on g.product_id = p.id
    where g.status = 'active' and (g.expires_at is null or g.expires_at > now())
    union all
    -- Hub: admins of every space of the organization run it together (G48).
    select m.profile_id, 'shared' from c join public.spaces s on s.organization_id = c.space_id
    join public.space_members m on m.space_id = s.id and m.role = 'owner'
    union all
    select pp.profile_id, null from c join public.person_profiles pp on pp.organization_id = c.space_id
  )
  select distinct on (r.profile_id) r.profile_id, r.role from r
  where public.can_read_community(target_community)
  order by r.profile_id, r.role nulls last;
$$;

-- Shared admins hold every group that no space owns, private ones too. A space's own groups stay with that space.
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
    or public.in_club(a.club_id, who))
  union
  select a.id from public.access_groups a
  where a.community_id = target_community and a.space_id is null and public.is_hub_moderator_of(target_community, who);
$$;

create or replace function public.channel_visible_of(c_id uuid, c_community uuid, c_group uuid, c_privacy text, who uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.reaches_community_of(c_community, who) or (
    c_group in (select public.member_groups_of(c_community, who))
    and (c_privacy = 'public'
      or exists (select 1 from public.channel_members cm where cm.channel_id = c_id and cm.profile_id = who)
      or (public.is_hub_moderator_of(c_community, who)
        and exists (select 1 from public.access_groups a where a.id = c_group and a.space_id is null)))
  );
$$;

-- Settings of the whole community.
create or replace function public.can_edit_community(target_community uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select (public.reaches_community(target_community)
      and public.has_capability(public.product_space(target_community), 'community.edit'))
    or public.is_hub_moderator_of(target_community, auth.uid());
$$;

-- One access group, by its community and the space that owns it (null = shared).
create function public.can_edit_group_in(target_community uuid, group_space uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select (public.reaches_community(target_community)
      and public.has_capability(public.product_space(target_community), 'community.edit'))
    or (group_space is null and public.is_hub_moderator_of(target_community, auth.uid()));
$$;

create function public.can_edit_shared_group(target_group uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select public.can_edit_group_in(a.community_id, a.space_id) from public.access_groups a where a.id = target_group), false);
$$;

create function public.channel_group(target_channel uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select c.access_group_id from public.channels c where c.id = target_channel;
$$;

create or replace function public.can_edit_meetup(target_meetup uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select public.can_edit_shared_group(m.access_group_id) or public.can_edit_space_group(m.access_group_id)
    from public.meetups m where m.id = target_meetup
  ), false);
$$;

drop policy access_groups_write on public.access_groups;
create policy access_groups_write on public.access_groups for all
  using (public.can_edit_group_in(community_id, space_id)) with check (public.can_edit_group_in(community_id, space_id));
drop policy channels_write on public.channels;
create policy channels_write on public.channels for all
  using (public.can_edit_shared_group(access_group_id) or public.can_edit_space_group(access_group_id))
  with check (public.can_edit_shared_group(access_group_id) or public.can_edit_space_group(access_group_id));
drop policy channel_members_write on public.channel_members;
create policy channel_members_write on public.channel_members for all
  using (public.can_edit_shared_group(public.channel_group(channel_id)))
  with check (public.can_edit_shared_group(public.channel_group(channel_id)));
drop policy channel_members_read on public.channel_members;
create policy channel_members_read on public.channel_members for select
  using (profile_id = auth.uid() or public.reaches_community(public.channel_community(channel_id))
    or public.can_edit_shared_group(public.channel_group(channel_id)));
drop policy channel_moderators_read on public.channel_moderators;
create policy channel_moderators_read on public.channel_moderators for select
  using (profile_id = auth.uid() or public.reaches_community(public.channel_community(channel_id))
    or public.can_edit_shared_group(public.channel_group(channel_id)));
drop policy channel_moderators_write on public.channel_moderators;
create policy channel_moderators_write on public.channel_moderators for all
  using (public.can_edit_shared_group(public.channel_group(channel_id)) and public.can_moderate_channel(channel_id))
  with check (public.can_edit_shared_group(public.channel_group(channel_id)) and public.can_moderate_channel(channel_id)
    and public.is_community_member(public.channel_community(channel_id), profile_id));
drop policy post_approval_members_read on public.post_approval_members;
create policy post_approval_members_read on public.post_approval_members for select
  using (profile_id = auth.uid() or public.reaches_community(community_id) or public.can_moderate_posts(community_id));
drop policy meetups_write on public.meetups;
create policy meetups_write on public.meetups for all
  using (public.can_edit_shared_group(access_group_id) or public.can_edit_space_group(access_group_id))
  with check (public.can_edit_shared_group(access_group_id) or public.can_edit_space_group(access_group_id));
drop policy challenges_write on public.challenges;
create policy challenges_write on public.challenges for all
  using (public.can_edit_shared_group(access_group_id)) with check (public.can_edit_shared_group(access_group_id));
create policy products_community_update on public.products for update
  using (kind = 'community' and public.can_edit_community(id))
  with check (kind = 'community' and public.has_capability(space_id, 'community.edit')
    and (status = 'published' or public.reaches_community(id)));

-- "Members can message the admins": on the hub that means every admin of the organization.
create or replace function public.can_start_dm(target_community uuid, other uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.can_reply_dm(target_community, other) and (
    public.reaches_community(target_community) or (
      public.community_feature(target_community, 'dms')
      and (
        coalesce((select s.founder_dms from public.community_settings s where s.community_id = target_community), true)
        or not (public.is_hub_moderator_of(target_community, other) or exists (
          select 1 from public.space_members m
          where m.space_id = public.product_space(target_community) and m.profile_id = other and m.role = 'owner'))
      )
    )
  );
$$;

-- 5. Front page.
alter table public.spaces add column front_page_text text check (length(front_page_text) <= 300);
alter table public.products add column on_front_page boolean not null default true;

-- 4. Spaces: what an admin changes on the row, and when a space goes live.
create function public.has_address(target_space uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.space_domains d where d.space_id = target_space)
    -- Own domain of the organization: every space sits at <name>.<domain>.
    or exists (select 1 from public.space_domains d
      where d.space_id = public.space_organization(target_space) and d.host not like '%.vercel.app');
$$;

create function public.spaces_admin_limits() returns trigger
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
  end if;
  return new;
end;
$$;
create trigger spaces_admin_limits before update on public.spaces for each row execute function public.spaces_admin_limits();

-- Hidden (archived): off the front page and closed to visitors; people who are in it stay in.
create function public.takes_part_in(target_space uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.in_space_of(target_space, auth.uid())
    or exists (select 1 from public.products p
      where p.space_id = target_space and p.kind = 'club' and public.in_club(p.id, auth.uid()));
$$;
drop policy spaces_read on public.spaces;
create policy spaces_read on public.spaces for select
  using (status = 'live' or public.is_space_staff(id) or (status = 'archived' and public.takes_part_in(id)) or public.is_platform_admin());

create or replace function public.can_read_library(target_space uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.spaces s where s.id = target_space and s.library_on and s.status <> 'draft')
    and public.takes_part_in(target_space);
$$;

create or replace function public.create_own_space(target_organization uuid, space_slug text, space_name text, owner_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  sid uuid;
begin
  if not (public.is_platform_admin() or public.is_organization_admin_of(target_organization, auth.uid())) then
    raise exception 'admin of the organization required' using errcode = '42501';
  end if;
  insert into public.spaces (organization_id, slug, name) values (target_organization, space_slug, space_name) returning id into sid;
  insert into public.space_members (space_id, profile_id, role) values (sid, auth.uid(), 'owner');
  perform public.add_space_profile(sid, auth.uid(), owner_name);
  return sid;
end;
$$;

-- The creator platform role is gone: making spaces belongs to the organization's admins.
create or replace function public.set_platform_role(person_email text, new_role text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  who uuid;
begin
  if not public.is_platform_admin() then
    raise exception 'platform admin required' using errcode = '42501';
  end if;
  if new_role is not null and new_role <> 'admin' then
    raise exception 'unknown platform role' using errcode = '22023';
  end if;
  select p.id into who from public.profiles p where p.email = lower(person_email);
  if who is null then
    return null;
  end if;
  if who = auth.uid() then
    raise exception 'you cannot change your own role' using errcode = '23514';
  end if;
  update public.profiles set is_platform_admin = new_role is not null where id = who;
  return who;
end;
$$;
drop function public.is_creator();
alter table public.profiles drop column is_creator;

-- 3. History. Written by triggers only.
create table public.change_log (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.spaces (id) on delete cascade,
  -- Null: the space is gone.
  space_id uuid references public.spaces (id) on delete set null,
  actor_id uuid references public.profiles (id) on delete set null,
  actor_name text,
  by_platform boolean not null,
  action text not null check (action in ('added', 'changed', 'removed')),
  what text not null,
  label text,
  -- [{field, from, to}]; from and to only for short plain fields.
  changes jsonb not null default '[]',
  created_at timestamptz not null default now()
);
create index change_log_organization on public.change_log (organization_id, created_at desc);
create index change_log_space on public.change_log (space_id, created_at desc);
alter table public.change_log enable row level security;
revoke insert, update, delete on public.change_log from anon, authenticated;
create policy change_log_read on public.change_log for select using (
  public.is_platform_admin() or case
    when space_id is null or space_id = organization_id then public.is_organization_admin(organization_id)
    else public.has_capability(space_id, 'settings.manage') end);

create function public.change_log_forget_name() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.actor_id is null then
    new.actor_name := null;
  end if;
  return new;
end;
$$;
create trigger change_log_forget_name before update on public.change_log for each row execute function public.change_log_forget_name();

-- The space a changed row belongs to.
create function public.change_space(what text, r jsonb) returns uuid
language sql stable security definer set search_path = '' as $$
  select case
    when what in ('channels', 'meetups', 'challenges') then coalesce(
      (select a.space_id from public.access_groups a where a.id = (r ->> 'access_group_id')::uuid),
      public.product_space((r ->> 'community_id')::uuid))
    else case what
    when 'spaces' then (r ->> 'id')::uuid
    when 'access_groups' then coalesce((r ->> 'space_id')::uuid, public.product_space((r ->> 'community_id')::uuid))
    when 'community_settings' then public.product_space((r ->> 'community_id')::uuid)
    when 'grants' then public.product_space((r ->> 'product_id')::uuid)
    when 'coaching_programs' then public.product_space((r ->> 'product_id')::uuid)
    when 'program_lessons' then public.product_space((r ->> 'program_id')::uuid)
    when 'lesson_steps' then (select l.space_id from public.lessons l where l.id = (r ->> 'lesson_id')::uuid)
    when 'parts' then (select s.space_id from public.steps s where s.id = (r ->> 'step_id')::uuid)
    when 'posts' then (
      select coalesce(a.space_id, public.product_space(c.community_id))
      from public.channels c join public.access_groups a on a.id = c.access_group_id where c.id = (r ->> 'channel_id')::uuid)
    else (r ->> 'space_id')::uuid end
  end;
$$;

create function public.change_label(what text, r jsonb) returns text
language sql stable security definer set search_path = '' as $$
  select left(case what
    when 'space_members' then (
      select pp.display_name from public.person_profiles pp
      where pp.profile_id = (r ->> 'profile_id')::uuid and pp.organization_id = public.space_organization((r ->> 'space_id')::uuid))
    when 'program_lessons' then (select l.title from public.lessons l where l.id = (r ->> 'lesson_id')::uuid)
    when 'lesson_steps' then (select s.title from public.steps s where s.id = (r ->> 'step_id')::uuid)
    when 'coaching_programs' then (select p.title from public.products p where p.id = (r ->> 'product_id')::uuid)
    when 'grants' then (select p.title from public.products p where p.id = (r ->> 'product_id')::uuid)
    when 'parts' then coalesce(r ->> 'title', (select s.title from public.steps s where s.id = (r ->> 'step_id')::uuid))
    when 'posts' then coalesce(nullif(r ->> 'title', ''), r ->> 'body')
    when 'comments' then r ->> 'body'
    else coalesce(r ->> 'title', r ->> 'name', r ->> 'code', r ->> 'host')
  end, 80);
$$;

create function public.write_change(target_space uuid, action text, what text, label text, changes jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  platform boolean := public.is_platform_admin();
  org uuid := public.space_organization(target_space);
begin
  -- An admin's work in their own space is not recorded: only shared parts and the platform owner's hand.
  if org is null or not (platform or target_space = org) then
    return;
  end if;
  insert into public.change_log (organization_id, space_id, actor_id, actor_name, by_platform, action, what, label, changes)
  values (org, target_space, me, coalesce(
      (select pp.display_name from public.person_profiles pp where pp.profile_id = me and pp.organization_id = org),
      (select pp.display_name from public.person_profiles pp where platform and pp.profile_id = me order by pp.created_at limit 1)),
    platform, action, what, label, changes);
end;
$$;

create function public.log_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  o jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  n jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  r jsonb := coalesce(n, o);
  diff jsonb := '[]';
  plain constant text[] := array['title', 'name', 'status', 'slug', 'host', 'role', 'price_cents', 'currency', 'code',
    'percent_off', 'amount_off_cents', 'privacy', 'read_only', 'active', 'front_page_text', 'on_front_page', 'is_primary', 'env'];
begin
  -- Depth > 1: a cascade or another trigger did it, not the person.
  if auth.uid() is null or pg_trigger_depth() > 1 then
    return null;
  end if;
  if tg_op = 'UPDATE' then
    select coalesce(jsonb_agg(case when k = any (plain)
        then jsonb_build_object('field', k, 'from', left(o ->> k, 120), 'to', left(n ->> k, 120))
        else jsonb_build_object('field', k) end order by k), '[]')
      into diff
      from jsonb_object_keys(n) k
      where n -> k is distinct from o -> k
        and k <> all (array['updated_at', 'created_at', 'position', 'draft', 'published_at', 'secret_id']);
    if diff = '[]' then
      return null;
    end if;
  elsif tg_table_name = 'space_members' then
    diff := jsonb_build_array(jsonb_build_object('field', 'role', 'from', o ->> 'role', 'to', n ->> 'role'));
  end if;
  if tg_table_name = 'spaces' and tg_op = 'DELETE' then
    if o ->> 'id' <> o ->> 'organization_id' then
      perform public.write_change((o ->> 'organization_id')::uuid, 'removed', 'spaces', o ->> 'name', diff);
    end if;
    return null;
  end if;
  perform public.write_change(public.change_space(tg_table_name, r),
    case tg_op when 'INSERT' then 'added' when 'DELETE' then 'removed' else 'changed' end,
    tg_table_name, public.change_label(tg_table_name, r), diff);
  return null;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array['spaces', 'space_branding', 'space_domains', 'space_members', 'access_groups', 'channels', 'community_settings',
    'products', 'offers', 'coupons', 'pages', 'site_nav', 'lessons', 'steps', 'program_lessons', 'lesson_steps', 'parts', 'resources', 'coaching_programs',
    'meetups', 'challenges', 'grants', 'payment_credentials'] loop
    execute format('create trigger zz_log_change after insert or update or delete on public.%I for each row execute function public.log_change()', t);
  end loop;
end $$;

-- Someone else's post or comment taken away, and every moderation step.
create function public.log_removed_words() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  o jsonb := to_jsonb(old);
begin
  if auth.uid() is null or pg_trigger_depth() > 1 or old.author_id = auth.uid() then
    return null;
  end if;
  if tg_table_name = 'comments' then
    if o ->> 'target_type' <> 'post' then
      return null;
    end if;
    o := o || jsonb_build_object('channel_id', public.post_channel((o ->> 'target_id')::uuid));
  end if;
  perform public.write_change(public.change_space('posts', o), 'removed', tg_table_name, public.change_label(tg_table_name, o), '[]');
  return null;
end;
$$;
create trigger zz_log_change after delete on public.posts for each row execute function public.log_removed_words();
create trigger zz_log_change after delete on public.comments for each row execute function public.log_removed_words();

create function public.log_moderation() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  label text := case new.target_type
    when 'post' then (select public.change_label('posts', to_jsonb(p)) from public.posts p where p.id = new.target_id)
    else (select public.change_label('comments', to_jsonb(c)) from public.comments c where c.id = new.target_id) end;
begin
  if auth.uid() is not null then
    perform public.write_change(public.change_space('posts', to_jsonb(new)), 'changed', new.target_type || 's', label,
      jsonb_build_array(jsonb_build_object('field', new.action)));
  end if;
  return null;
end;
$$;
create trigger zz_log_change after insert on public.moderation_log for each row execute function public.log_moderation();

revoke execute on function public.write_change(uuid, text, text, text, jsonb), public.change_space(text, jsonb), public.change_label(text, jsonb),
  public.log_change(), public.log_removed_words(), public.log_moderation(), public.spaces_admin_limits(), public.change_log_forget_name()
  from public, anon, authenticated;
revoke execute on function public.is_organization_admin_of(uuid, uuid) from public, anon, authenticated;
