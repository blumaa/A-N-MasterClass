-- Super admins act as owner in every space (G1): every capability, staff, all communities.
-- Others gain nothing; the admin is not added to space_members.
begin;
select plan(7);
select tests.one_organization();

do $$
begin
  perform tests.create_supabase_user('po-admin', 'po-admin@sqltest.dev');
  perform tests.create_supabase_user('po-other', 'po-other@sqltest.dev');
  update public.profiles set is_platform_admin = true where id = tests.get_supabase_uid('po-admin');
  insert into public.spaces (id, slug, name) values ('44044044-4404-4404-8404-440440440440', 'po-space', 'PO');
  insert into public.products (id, space_id, kind, slug, title)
    values ('44044044-4404-4404-8404-440440440441', '44044044-4404-4404-8404-440440440440', 'community', 'po-c', 'PO C');
end $$;

select tests.authenticate_as('po-other');
select ok(not public.has_capability('44044044-4404-4404-8404-440440440440', 'settings.manage'), 'others: no capability');
select is(public.space_role('44044044-4404-4404-8404-440440440440'), null, 'others: no role');

select tests.authenticate_as('po-admin');
select is(public.space_role('44044044-4404-4404-8404-440440440440'), 'owner', 'super admin: owner role');
select ok(public.has_capability('44044044-4404-4404-8404-440440440440', 'staff.manage'), 'super admin: owner capability');
select ok(public.is_space_staff('44044044-4404-4404-8404-440440440440'), 'super admin: staff');
select ok(public.reaches_community('44044044-4404-4404-8404-440440440441'), 'super admin: reaches every community');
reset role;
select is((select count(*)::int from public.space_members where space_id = '44044044-4404-4404-8404-440440440440'), 0,
  'not added as a member');

select * from finish(true);
rollback;
