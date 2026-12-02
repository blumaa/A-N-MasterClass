-- Header shows the logo, the site title (space name) or both. 'logo' = old behaviour
-- (logo when uploaded, else the name). Mirrors HEADER_DISPLAYS in src/lib/data/types.ts.
alter table public.space_branding
  add column header_display text not null default 'logo'
  constraint space_branding_header_display check (header_display in ('logo', 'title', 'both'));
