-- G31 step 3: space staff (products.edit) manage their space group in the hub and its channels.
-- Only their own group. Channel order is per access group (each group is one sidebar section).

-- Caller may edit this space group: products.edit in the group's space.
create function public.can_edit_space_group(target_group uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select a.space_id is not null and public.has_capability(a.space_id, 'products.edit')
    from public.access_groups a where a.id = target_group
  ), false);
$$;

-- Make (not change, not delete) the own space group. Hub only: trigger access_groups_space_in_hub.
create policy access_groups_space_insert on public.access_groups for insert to authenticated
  with check (space_id is not null and public.has_capability(space_id, 'products.edit'));

drop policy channels_write on public.channels;
create policy channels_write on public.channels for all to authenticated
  using ((public.reaches_community(community_id) and public.has_capability(public.product_space(community_id), 'products.edit'))
    or public.can_edit_space_group(access_group_id))
  with check ((public.reaches_community(community_id) and public.has_capability(public.product_space(community_id), 'products.edit'))
    or public.can_edit_space_group(access_group_id));

create or replace function public.move_row(target_table text, target_id uuid, direction text) returns void
language plpgsql security invoker set search_path = '' as $$
declare
  scope_col text;
  scope_id uuid;
  my_pos integer;
  other_id uuid;
  other_pos integer;
begin
  scope_col := case target_table
    when 'modules' then 'program_id'
    when 'steps' then 'module_id'
    when 'parts' then 'step_id'
    when 'channels' then 'access_group_id'
  end;
  if scope_col is null then
    raise exception 'move_row: unknown table %', target_table using errcode = '22023';
  end if;
  if direction not in ('up', 'down') then
    raise exception 'move_row: direction must be up or down' using errcode = '22023';
  end if;

  execute format('select %I, position from public.%I where id = $1 for update', scope_col, target_table)
    into scope_id, my_pos using target_id;
  if scope_id is null then
    return;
  end if;

  execute format(
    'select id, position from public.%I where %I = $1 and id <> $2 and %s order by position %s, id limit 1 for update',
    target_table, scope_col,
    case direction when 'up' then 'position <= $3' else 'position >= $3' end,
    case direction when 'up' then 'desc' else 'asc' end
  ) into other_id, other_pos using scope_id, target_id, my_pos;
  if other_id is null then
    return;
  end if;
  -- Equal positions (legacy rows): nudge so the swap still changes the order.
  if other_pos = my_pos then
    other_pos := case direction when 'up' then my_pos - 1 else my_pos + 1 end;
  end if;

  execute format('update public.%I set position = $1 where id = $2', target_table) using other_pos, target_id;
  execute format('update public.%I set position = $1 where id = $2', target_table) using my_pos, other_id;
end;
$$;
