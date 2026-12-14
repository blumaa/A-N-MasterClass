-- G29 step 4: space owners moderate the Discover Kinbaku hub community.
-- Hub reach = in_community_of (every signed-in person), not staff reach_community.
-- Super admins already resolve as owner in every space (G1). Admins/members of other spaces do not.

create or replace function public.is_hub_moderator_of(target_community uuid, who uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select who is not null
    and public.is_hub_space(public.product_space(target_community))
    and exists (select 1 from public.space_members m where m.profile_id = who and m.role = 'owner');
$$;
revoke execute on function public.is_hub_moderator_of(uuid, uuid) from public, anon, authenticated;

create or replace function public.can_moderate_posts(target_community uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select (public.reaches_community(target_community)
          and public.has_capability(public.product_space(target_community), 'community.moderate'))
      or (public.in_community_of(target_community, auth.uid())
          and public.is_hub_moderator_of(target_community, auth.uid()));
$$;

create or replace function public.can_moderate_comments(target_community uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select (public.reaches_community(target_community)
          and public.has_capability(public.product_space(target_community), 'comments.moderate'))
      or (public.in_community_of(target_community, auth.uid())
          and public.is_hub_moderator_of(target_community, auth.uid()));
$$;

create or replace function public.can_moderate_channel_of(target_channel uuid, who uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((
    select (public.reaches_community_of(c.community_id, who)
            and public.has_capability_of(public.product_space(c.community_id), 'community.moderate', who))
        or (public.in_community_of(c.community_id, who) and public.is_hub_moderator_of(c.community_id, who))
        or (exists (select 1 from public.channel_moderators cm where cm.channel_id = c.id and cm.profile_id = who)
            and public.channel_visible_of(c.id, c.community_id, c.access_group_id, c.privacy, who))
    from public.channels c where c.id = target_channel
  ), false);
$$;

-- Report receivers: hub channels also reach every space owner.
create or replace function public.channel_moderator_ids(target_channel uuid)
returns setof uuid language sql stable security definer set search_path = '' as $$
  select distinct x.profile_id from (
    select m.profile_id from public.channels c
    join public.products p on p.id = c.community_id
    join public.space_members m on m.space_id = p.space_id
    where c.id = target_channel
    union
    select m.profile_id from public.channels c
    join public.space_members m on m.role = 'owner'
    where c.id = target_channel and public.is_hub_space(public.product_space(c.community_id))
    union
    select cm.profile_id from public.channel_moderators cm where cm.channel_id = target_channel
  ) x
  where public.can_read_channel(target_channel) and public.can_moderate_channel_of(target_channel, x.profile_id);
$$;
