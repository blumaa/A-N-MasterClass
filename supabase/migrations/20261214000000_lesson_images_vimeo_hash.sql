-- Lesson images + unlisted Vimeo videos.
-- 1. Image parts: picture in file_path (bucket resources, program folder, same as downloads),
--    alt_text = description for screen readers. TS mirror: PART_ALT_MAX.
-- 2. Vimeo ref = "<id>" or "<id>/<hash>". Unlisted videos play only with the hash.
--    TS mirror: VIMEO_REF (src/lib/video/vimeo.ts).

alter table public.parts
  add column alt_text text constraint parts_alt_text check (char_length(alt_text) <= 500);

alter table public.parts drop constraint parts_vimeo_id_check;
alter table public.parts
  add constraint parts_vimeo_ref check (vimeo_id ~ '^[0-9]+(?:/[0-9a-f]+)?$');

alter table public.meetups drop constraint meetups_replay;
alter table public.meetups
  add constraint meetups_replay check (replay_vimeo_id ~ '^[0-9]+(?:/[0-9a-f]+)?$');

alter table public.meetup_occurrences drop constraint meetup_occurrences_replay;
alter table public.meetup_occurrences
  add constraint meetup_occurrences_replay check (replay_vimeo_id ~ '^[0-9]+(?:/[0-9a-f]+)?$');
