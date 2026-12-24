-- One profile per person (G30 step 4): one name, photo and bio on every site.
-- person_profiles holds them. space_profiles says only who belongs to a space.
-- Step 1 of 2: old name columns stay until the new code is live; the next migration drops them.

create table public.person_profiles (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  display_name text not null
    constraint person_profiles_display_name check (length(trim(display_name)) > 0 and length(display_name) <= 80),
  avatar_path text,
  bio text constraint person_profiles_bio_length check (length(bio) <= 1000),
  created_at timestamptz not null default now(),
  -- Own avatar folder of any space (<space>/avatars/<profile>/<name>). Same rule as isAvatarPath in
  -- src/lib/storage/siteImages.ts.
  constraint person_profiles_avatar_path check (avatar_path ~ ('^[0-9a-f-]{36}/avatars/' || profile_id::text || '/[^/]+$'))
);

-- Oldest name, photo and bio win.
insert into public.person_profiles (profile_id, display_name, avatar_path, bio, created_at)
select profile_id,
  (array_agg(display_name order by created_at, space_id))[1],
  (array_agg(avatar_path order by created_at, space_id) filter (where avatar_path is not null))[1],
  (array_agg(bio order by created_at, space_id) filter (where bio is not null))[1],
  min(created_at)
from public.space_profiles group by profile_id;

create index space_profiles_profile on public.space_profiles (profile_id);
alter table public.space_profiles alter column display_name drop not null;
-- Everyone in a space has a name.
alter table public.space_profiles add constraint space_profiles_person_fkey
  foreign key (profile_id) references public.person_profiles (profile_id) on delete cascade;

alter table public.person_profiles enable row level security;
-- Readable when a space_profiles row of the person is readable (that table's policy decides).
create policy person_profiles_read on public.person_profiles for select
  using (profile_id = auth.uid() or public.is_platform_admin()
    or exists (select 1 from public.space_profiles sp where sp.profile_id = person_profiles.profile_id));
create policy person_profiles_insert on public.person_profiles for insert
  with check (profile_id = auth.uid() or public.is_platform_admin());
create policy person_profiles_update on public.person_profiles for update
  using (profile_id = auth.uid()) with check (profile_id = auth.uid());

-- Discover is open to every signed-in person (is_hub_space), so they may add their own row there.
-- Before: only staff and buyers, so a free member could not save a profile.
drop policy space_profiles_insert on public.space_profiles;
create policy space_profiles_insert on public.space_profiles for insert
  with check ((profile_id = auth.uid() and (public.is_space_participant(space_id) or public.is_hub_space(space_id)))
    or public.is_platform_admin());

-- Temporary, for app code from before this migration: it still writes names to space_profiles.
create function public.space_profiles_compat() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    update public.person_profiles set display_name = new.display_name, avatar_path = new.avatar_path, bio = new.bio
    where profile_id = new.profile_id;
    return new;
  end if;
  if new.display_name is not null then
    insert into public.person_profiles (profile_id, display_name) values (new.profile_id, new.display_name)
    on conflict do nothing;
  end if;
  new.display_name := (select p.display_name from public.person_profiles p where p.profile_id = new.profile_id);
  return new;
end;
$$;
revoke execute on function public.space_profiles_compat() from public, anon, authenticated;
create trigger space_profiles_compat before insert or update of display_name, avatar_path, bio on public.space_profiles
  for each row execute function public.space_profiles_compat();

-- Storage cleanup: the photo path moved.
create or replace function public.storage_columns() returns table (tbl text, col text, bucket text)
language sql immutable set search_path = '' as $$
  values
    ('parts', 'file_path', 'resources'),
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
revoke execute on function public.storage_columns() from public, anon, authenticated;
drop trigger space_profiles_storage_trash on public.space_profiles;
create trigger person_profiles_storage_trash after delete or update of avatar_path on public.person_profiles
  for each row execute function public.queue_storage_trash('site', 'avatar_path');

-- Puts a person in a space. person_name counts only for someone with no name yet.
create function public.add_space_profile(target_space uuid, who uuid, person_name text) returns void
language sql security definer set search_path = '' as $$
  insert into public.person_profiles (profile_id, display_name) values (who, person_name) on conflict do nothing;
  insert into public.space_profiles (space_id, profile_id) values (target_space, who) on conflict do nothing;
$$;
revoke execute on function public.add_space_profile(uuid, uuid, text) from public, anon, authenticated;

-- Same bodies as before; names come from person_profiles, new people go in through add_space_profile.
create or replace function public.fulfil_order(target_order uuid, capture text, buyer uuid, display_name text)
returns public.orders
language plpgsql security definer set search_path = '' as $$
declare
  o public.orders;
begin
  select * into o from public.orders where id = target_order for update;
  if not found then
    raise exception 'order % not found', target_order using errcode = 'P0002';
  end if;
  if o.status <> 'created' then
    return o;
  end if;
  if capture is null and o.provider <> 'free' then
    raise exception 'order % needs a capture', target_order using errcode = '23514';
  end if;

  perform public.add_space_profile(o.space_id, buyer, display_name);

  -- An expired grant (subscription cancelled at period end, G5) still has status active and
  -- would block the new grant under grants_one_active. A subscription grant would end with the
  -- subscription. Revoke both first so the purchase gives a permanent grant.
  update public.grants g set status = 'revoked'
  where g.profile_id = buyer and g.status = 'active' and (g.expires_at <= now() or g.subscription_id is not null)
    and exists (
      select 1 from public.offer_products op
      where (op.offer_id = o.offer_id or op.offer_id = o.bump_offer_id)
        and op.product_id = g.product_id and op.access_group_id is not distinct from g.access_group_id
    );

  insert into public.grants (product_id, profile_id, access_group_id, source, order_id)
  select distinct op.product_id, buyer, op.access_group_id, 'purchase', o.id
  from public.offer_products op
  where op.offer_id = o.offer_id or op.offer_id = o.bump_offer_id
  on conflict (product_id, profile_id, coalesce(access_group_id, '00000000-0000-0000-0000-000000000000'::uuid))
    where status = 'active' do nothing;

  insert into public.contacts (space_id, email, profile_id, marketing_consent, consent_at, consent_source)
  values (
    o.space_id, o.email, buyer, o.marketing_consent,
    case when o.marketing_consent then o.created_at end,
    case when o.marketing_consent then 'checkout' end
  )
  on conflict (space_id, email) do update set
    profile_id = excluded.profile_id,
    marketing_consent = public.contacts.marketing_consent or excluded.marketing_consent,
    consent_at = case when public.contacts.marketing_consent then public.contacts.consent_at else excluded.consent_at end,
    consent_source = case when public.contacts.marketing_consent then public.contacts.consent_source else excluded.consent_source end;

  update public.orders
  set status = 'paid', capture_id = coalesce(capture, capture_id), profile_id = buyer, paid_at = now()
  where id = o.id
  returning * into o;
  return o;
end;
$$;

create or replace function public.space_staff(target_space uuid)
returns table (profile_id uuid, role text, display_name text, email text)
language sql stable security definer set search_path = '' as $$
  select m.profile_id, m.role, coalesce(pp.display_name, pr.email::text), pr.email::text
  from public.space_members m
  join public.profiles pr on pr.id = m.profile_id
  left join public.person_profiles pp on pp.profile_id = m.profile_id
  where m.space_id = target_space and public.has_capability(target_space, 'staff.manage');
$$;

create or replace function public.add_staff(target_space uuid, staff_email text, staff_role text, staff_name text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  who uuid;
begin
  if not public.has_capability(target_space, 'staff.manage') then
    raise exception 'staff.manage required' using errcode = '42501';
  end if;
  if staff_role not in ('admin', 'assistant', 'support') then
    raise exception 'staff role must be admin, assistant or support' using errcode = '23514';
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

create or replace function public.add_person(target_space uuid, person_email text, person_name text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  who uuid;
begin
  if not public.has_capability(target_space, 'customers.manage') then
    raise exception 'customers.manage required' using errcode = '42501';
  end if;
  select p.id into who from public.profiles p where p.email = lower(person_email);
  if who is null then
    return null;
  end if;
  perform public.add_space_profile(target_space, who, person_name);
  return who;
end;
$$;

create or replace function public.create_own_space(space_slug text, space_name text, owner_name text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  sid uuid;
begin
  if not (public.is_creator() or public.is_platform_admin()) then
    raise exception 'creator required' using errcode = '42501';
  end if;
  insert into public.spaces (slug, name) values (space_slug, space_name) returning id into sid;
  insert into public.space_members (space_id, profile_id, role) values (sid, auth.uid(), 'owner');
  perform public.add_space_profile(sid, auth.uid(), owner_name);
  return sid;
end;
$$;

create or replace function public.shared_certificate(target_space uuid, token text)
returns table (member_name text, program_title text, issued_at timestamptz, serial uuid)
language sql stable security definer set search_path = '' as $$
  select pp.display_name, p.title, c.issued_at, c.id
  from public.certificates c
  join public.products p on p.id = c.program_id
  join public.space_profiles sp on sp.space_id = p.space_id and sp.profile_id = c.profile_id
  join public.person_profiles pp on pp.profile_id = sp.profile_id
  where c.share_token = token and p.space_id = target_space and p.certificates;
$$;

create or replace function public.member_space_data(target_space uuid, target_profile uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  with sp as (select public.space_product_ids(target_space) as id),
  steps as (
    select s.id from public.steps s join public.modules m on m.id = s.module_id where m.program_id in (select id from sp)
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
    'progress', coalesce((select jsonb_agg(jsonb_build_object('step_id', x.step_id, 'completed_at', x.completed_at) order by x.completed_at)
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
