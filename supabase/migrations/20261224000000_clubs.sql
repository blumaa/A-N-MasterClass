-- G32 step 1: clubs. A club is a product (kind 'club') of a space; many per space. Any signed-in
-- person joins a published club free (club_members). Each club has one access group with a channel
-- in the hub community: space_id = owner space (staff edit and moderate as in G31), club_id = club.

alter table public.products drop constraint products_kind_check;
alter table public.products add constraint products_kind_check
  check (kind in ('program', 'community', 'coaching', 'podcast', 'download', 'club'));

create table public.club_members (
  club_id uuid not null references public.products (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (club_id, profile_id)
);
create index club_members_profile on public.club_members (profile_id);
alter table public.club_members enable row level security;

-- Own rows; staff see and remove the members of their clubs.
create policy club_members_read on public.club_members for select to authenticated
  using (profile_id = auth.uid() or public.has_capability(public.product_space(club_id), 'products.edit'));
create policy club_members_join on public.club_members for insert to authenticated
  with check (profile_id = auth.uid());
create policy club_members_leave on public.club_members for delete to authenticated
  using (profile_id = auth.uid() or public.has_capability(public.product_space(club_id), 'products.edit'));

create function public.club_members_published() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.products p
    where p.id = new.club_id and p.kind = 'club' and p.status = 'published') then
    raise exception 'not a published club' using errcode = '23514';
  end if;
  return new;
end;
$$;
create trigger club_members_published before insert on public.club_members
  for each row execute function public.club_members_published();
revoke execute on function public.club_members_published() from public, anon, authenticated;

-- Club groups sit next to the one group per space.
alter table public.access_groups
  add column club_id uuid references public.products (id) on delete cascade,
  add constraint access_groups_club_has_space check (club_id is null or space_id is not null);
create unique index access_groups_one_per_club on public.access_groups (club_id) where club_id is not null;
drop index public.access_groups_one_per_space;
create unique index access_groups_one_per_space on public.access_groups (community_id, space_id)
  where space_id is not null and club_id is null;

create or replace function public.access_groups_space_in_hub() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.space_id is not null and not public.is_hub_space(public.product_space(new.community_id)) then
    raise exception 'space group needs the hub community' using errcode = '23514';
  end if;
  if new.club_id is not null and not exists (
    select 1 from public.products p where p.id = new.club_id and p.kind = 'club' and p.space_id = new.space_id) then
    raise exception 'club group needs a club of its space' using errcode = '23514';
  end if;
  return new;
end;
$$;

-- Club groups come from the products_club_group trigger only.
drop policy access_groups_space_insert on public.access_groups;
create policy access_groups_space_insert on public.access_groups for insert to authenticated
  with check (space_id is not null and club_id is null and public.has_capability(space_id, 'products.edit'));

-- New club: its hub group and first channel.
create function public.products_club_group() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  hub uuid;
  new_group uuid;
begin
  select p.id into hub from public.products p where p.kind = 'community' and public.is_hub_space(p.space_id);
  if hub is null then
    raise exception 'a club needs the hub community' using errcode = '23514';
  end if;
  insert into public.access_groups (community_id, title, space_id, club_id)
    values (hub, new.title, new.space_id, new.id) returning id into new_group;
  insert into public.channels (community_id, access_group_id, title) values (hub, new_group, new.title);
  return null;
end;
$$;
create trigger products_club_group after insert on public.products
  for each row when (new.kind = 'club') execute function public.products_club_group();

-- Rename: group, and the channel while it still has the club's name.
create function public.products_club_rename() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.access_groups set title = new.title where club_id = new.id;
  update public.channels c set title = new.title from public.access_groups a
    where a.id = c.access_group_id and a.club_id = new.id and c.title = old.title;
  return null;
end;
$$;
create trigger products_club_rename after update of title on public.products
  for each row when (new.kind = 'club' and new.title is distinct from old.title)
  execute function public.products_club_rename();

-- Club or space deleted: its group goes by cascade, so its content goes first (FKs are on delete
-- restrict). A direct delete of a group in use is still refused: its club and space still exist.
create function public.access_groups_drop_content() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (old.club_id is not null and not exists (select 1 from public.products p where p.id = old.club_id))
    or (old.space_id is not null and not exists (select 1 from public.spaces s where s.id = old.space_id)) then
    delete from public.meetups where access_group_id = old.id;
    delete from public.challenges where access_group_id = old.id;
    delete from public.channels where access_group_id = old.id;
  end if;
  return old;
end;
$$;
create trigger access_groups_drop_content before delete on public.access_groups
  for each row execute function public.access_groups_drop_content();

revoke execute on function public.products_club_group() from public, anon, authenticated;
revoke execute on function public.products_club_rename() from public, anon, authenticated;
revoke execute on function public.access_groups_drop_content() from public, anon, authenticated;

-- Club group: joined members of a published club, and staff of the space (drafts too).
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
    or exists (select 1 from public.club_members cm join public.products p on p.id = cm.club_id
      where cm.club_id = a.club_id and cm.profile_id = who and p.status = 'published'));
$$;

-- Clubs are free, like communities.
create or replace function public.offer_products_not_community() returns trigger
language plpgsql set search_path = '' as $$
declare
  product_kind text;
begin
  select p.kind into product_kind from public.products p where p.id = new.product_id;
  if product_kind = 'community' then
    raise exception 'communities are not sold in offers' using errcode = '23514';
  elsif product_kind = 'club' then
    raise exception 'clubs are not sold in offers' using errcode = '23514';
  end if;
  return new;
end;
$$;

-- Member data: same bodies as 20261120000000 and 20261115000000, plus club_members.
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
    'profile', (select to_jsonb(r) - 'space_id' - 'profile_id' from public.space_profiles r
                where r.space_id = target_space and r.profile_id = target_profile),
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
    'blocks', coalesce((select jsonb_agg(jsonb_build_object('community', pr.title, 'blocked', sp2.display_name) order by pr.title, sp2.display_name)
                       from public.blocks b join public.products pr on pr.id = b.community_id
                       left join public.space_profiles sp2 on sp2.space_id = target_space and sp2.profile_id = b.blocked_id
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
  delete from public.step_progress x using public.steps s, public.modules m
    where s.id = x.step_id and m.id = s.module_id and x.profile_id = target_profile and m.program_id = any(products);
  delete from public.video_position v using public.parts p, public.steps s, public.modules m
    where p.id = v.part_id and s.id = p.step_id and m.id = s.module_id
      and v.profile_id = target_profile and m.program_id = any(products);
  delete from public.quiz_attempts q using public.parts p, public.steps s, public.modules m
    where p.id = q.part_id and s.id = p.step_id and m.id = s.module_id
      and q.profile_id = target_profile and m.program_id = any(products);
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
