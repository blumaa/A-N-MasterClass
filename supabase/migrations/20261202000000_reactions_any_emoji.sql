-- Reactions: any emoji (was 6 fixed). App validates a single emoji (src/lib/text/emoji.ts);
-- DB only caps length. Keep the cap in sync with EMOJI_MAX_LENGTH (sqlMirror test).
alter table public.reactions drop constraint reactions_emoji;
alter table public.reactions
  add constraint reactions_emoji check (char_length(emoji) between 1 and 32);
