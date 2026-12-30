-- Show blog on/off per space (G62). Off: visitors read no posts; posts and menu links stay saved.
alter table public.site_nav add column blog_on boolean not null default true;

-- Same columns as before: only the filter is new. No row = on.
create or replace view public.published_pages with (security_barrier = true) as
  select id, space_id, kind, slug, title, is_home, legal_kind, seo_title, seo_description, published, published_at
  from public.pages
  where published is not null
    and (kind <> 'post' or not exists (
      select 1 from public.site_nav n where n.space_id = pages.space_id and not n.blog_on
    ));
