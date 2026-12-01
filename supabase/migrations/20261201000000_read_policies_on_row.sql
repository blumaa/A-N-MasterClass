-- Read policies decide from the row's own columns, not by looking the row up by id.
-- INSERT ... RETURNING (supabase-js .insert().select()) checks the new row against the SELECT policy.
-- A stable function that selects the row by id runs on the statement's snapshot and cannot see it,
-- so every user insert failed with 42501. Each can_read_x(id) now calls a row-level x_visible(...),
-- and the policy calls the same x_visible with its columns: one rule, two entry points.

-- Posts -----------------------------------------------------------------------
create function public.post_visible(p_channel uuid, p_hidden_at timestamptz, p_status text, p_author uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.can_read_channel(p_channel)
    and (public.can_moderate_channel(p_channel)
      or (p_hidden_at is null and (p_status = 'published' or p_author = auth.uid())));
$$;

create or replace function public.can_read_post(target_post uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select public.post_visible(p.channel_id, p.hidden_at, p.status, p.author_id)
    from public.posts p where p.id = target_post
  ), false);
$$;

drop policy posts_read on public.posts;
create policy posts_read on public.posts for select
  using (public.post_visible(channel_id, hidden_at, status, author_id));

-- Comments --------------------------------------------------------------------
create function public.comment_visible(c_target_type text, c_target_id uuid, c_hidden_at timestamptz) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.can_read_comment_target(c_target_type, c_target_id)
    and (c_hidden_at is null or public.can_moderate_comment_target(c_target_type, c_target_id));
$$;

create or replace function public.can_read_comment(target_comment uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select public.comment_visible(c.target_type, c.target_id, c.hidden_at)
    from public.comments c where c.id = target_comment
  ), false);
$$;

drop policy comments_read on public.comments;
create policy comments_read on public.comments for select
  using (public.comment_visible(target_type, target_id, hidden_at));

-- Channels --------------------------------------------------------------------
create function public.channel_visible(c_id uuid, c_community uuid, c_group uuid, c_privacy text) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.reaches_community(c_community) or (
    c_group in (select public.member_groups(c_community))
    and (c_privacy = 'public' or exists (
      select 1 from public.channel_members cm where cm.channel_id = c_id and cm.profile_id = auth.uid()))
  );
$$;

create or replace function public.can_read_channel(target_channel uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select public.channel_visible(c.id, c.community_id, c.access_group_id, c.privacy)
    from public.channels c where c.id = target_channel
  ), false);
$$;

drop policy channels_read on public.channels;
create policy channels_read on public.channels for select
  using (public.channel_visible(id, community_id, access_group_id, privacy));

-- Challenges ------------------------------------------------------------------
create function public.challenge_visible(c_community uuid, c_group uuid, c_show_before_start boolean, c_starts_at timestamptz) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.can_read_community(c_community)
    and public.community_feature(c_community, 'challenges')
    and public.reaches_group(c_community, c_group)
    and (public.reaches_community(c_community) or c_show_before_start or c_starts_at <= now());
$$;

create or replace function public.can_read_challenge(target_challenge uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select public.challenge_visible(c.community_id, c.access_group_id, c.show_before_start, c.starts_at)
    from public.challenges c where c.id = target_challenge
  ), false);
$$;

drop policy challenges_read on public.challenges;
create policy challenges_read on public.challenges for select
  using (public.challenge_visible(community_id, access_group_id, show_before_start, starts_at));

-- Meetups ---------------------------------------------------------------------
create function public.meetup_visible(m_community uuid, m_group uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.can_read_community(m_community)
    and public.community_feature(m_community, 'meetups')
    and public.reaches_group(m_community, m_group);
$$;

create or replace function public.can_read_meetup(target_meetup uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select public.meetup_visible(m.community_id, m.access_group_id)
    from public.meetups m where m.id = target_meetup
  ), false);
$$;

drop policy meetups_read on public.meetups;
create policy meetups_read on public.meetups for select
  using (public.meetup_visible(community_id, access_group_id));

