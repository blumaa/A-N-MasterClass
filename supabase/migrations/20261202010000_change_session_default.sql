-- Cancel = change_coaching_session without new_start. Default null makes the arg optional in
-- generated types (they cannot mark args nullable). Body unchanged.
create or replace function public.change_coaching_session(target_session uuid, new_start timestamptz default null)
returns public.coaching_sessions
language plpgsql security definer set search_path = '' as $$
declare
  s public.coaching_sessions;
  cutoff integer;
begin
  select * into s from public.coaching_sessions where id = target_session for update;
  if s.id is null or s.client_id is distinct from auth.uid() then
    raise exception 'no such session' using errcode = '23503';
  end if;
  select coalesce((select c.cancel_cutoff_hours from public.coach_settings c where c.space_id = s.space_id), 24) into cutoff;
  if s.status <> 'scheduled' or s.starts_at - now() < make_interval(hours => cutoff) then
    raise exception 'sessions can be changed until % hours before they start', cutoff using errcode = '23514';
  end if;
  if new_start is null then
    update public.coaching_sessions set status = 'cancelled', cancelled_at = now() where id = s.id returning * into s;
  else
    if new_start <= now() then
      raise exception 'new time must be in the future' using errcode = '23514';
    end if;
    update public.coaching_sessions
    set starts_at = new_start, ends_at = new_start + (s.ends_at - s.starts_at)
    where id = s.id returning * into s;
  end if;
  return s;
end;
$$;
