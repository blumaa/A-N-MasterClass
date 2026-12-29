-- Each space picks one of five looks (G52): letters, corners, layout. Colours stay separate.
-- Mirrors LOOK_IDS (src/tokens/looks.ts). Three new fonts: mirrors FONT_IDS (src/lib/fonts/catalog.ts).
alter table public.space_branding
  add column look text not null default 'personal'
  constraint space_branding_look check (look in ('tiles', 'calm', 'personal', 'stage', 'poster'));

alter table public.space_branding
  drop constraint space_branding_font_heading_check,
  add constraint space_branding_font_heading_check check (font_heading in ('inter', 'dm-sans', 'source-sans-3', 'lora', 'playfair-display', 'fraunces', 'poppins', 'archivo', 'zilla-slab')),
  drop constraint space_branding_font_body_check,
  add constraint space_branding_font_body_check check (font_body in ('inter', 'dm-sans', 'source-sans-3', 'lora', 'playfair-display', 'fraunces', 'poppins', 'archivo', 'zilla-slab'));
