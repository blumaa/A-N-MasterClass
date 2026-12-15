-- G31 step 2: one community. Each space community moves into the Discover hub, under its space group.
-- Old community product deleted after (cascade: grants, settings, default group).

-- Attachment folder rule: check only when the path is set or changed.
-- Moved rows keep their old paths (files stay where they are).
drop trigger messages_attachment_check on public.messages;
create trigger messages_attachment_check before insert or update of attachment_path on public.messages
  for each row execute function public.messages_attachment_check();

create function public.merge_community_into_hub(c uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  hub uuid;
  sp uuid;
  g uuid;
  base int;
begin
  select p.id into hub from public.products p join public.spaces s on s.id = p.space_id
    where s.slug = 'discover' and p.kind = 'community';
  select p.space_id into sp from public.products p where p.id = c and p.kind = 'community';
  if sp is null or c = hub then
    raise exception 'not a space community: %', c using errcode = '22023';
  end if;

  insert into public.access_groups (community_id, title, space_id)
    select hub, s.name, s.id from public.spaces s where s.id = sp
    on conflict do nothing;
  select a.id into g from public.access_groups a where a.community_id = hub and a.space_id = sp;

  select coalesce(max(ch.position), -1) + 1 into base from public.channels ch where ch.community_id = hub;
  update public.channels set community_id = hub, access_group_id = g, position = base + position
    where community_id = c;
  update public.meetups set community_id = hub, access_group_id = g where community_id = c;
  update public.challenges set community_id = hub, access_group_id = g where community_id = c;

  -- DMs: a pair already talking in the hub keeps the hub thread.
  update public.messages m set thread_id = h.id
    from public.dm_threads t join public.dm_threads h
      on h.community_id = hub and h.a_id = t.a_id and h.b_id = t.b_id
    where t.community_id = c and m.thread_id = t.id;
  delete from public.dm_threads t using public.dm_threads h
    where t.community_id = c and h.community_id = hub and h.a_id = t.a_id and h.b_id = t.b_id;
  update public.dm_threads set community_id = hub where community_id = c;

  delete from public.blocks b using public.blocks h
    where b.community_id = c and h.community_id = hub
      and h.blocker_id = b.blocker_id and h.blocked_id = b.blocked_id;
  update public.blocks set community_id = hub where community_id = c;
  delete from public.post_approval_members b using public.post_approval_members h
    where b.community_id = c and h.community_id = hub and h.profile_id = b.profile_id;
  update public.post_approval_members set community_id = hub where community_id = c;

  update public.points_ledger set community_id = hub where community_id = c;
  update public.notifications set community_id = hub where community_id = c;
  update public.moderation_log set community_id = hub where community_id = c;
  update public.reports set community_id = hub where community_id = c;

  delete from public.products where id = c;
end;
$$;
revoke execute on function public.merge_community_into_hub(uuid) from public, anon, authenticated;

do $$
declare r record;
begin
  for r in select p.id from public.products p join public.spaces s on s.id = p.space_id
    where p.kind = 'community' and s.slug <> 'discover'
  loop
    perform public.merge_community_into_hub(r.id);
  end loop;
end $$;
