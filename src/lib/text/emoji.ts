// One emoji (a single grapheme: pictograph + modifiers/ZWJ parts, flag, keycap) for reactions.
// Server-side gate; the DB only caps length (no RGI regex in SQL).
export const EMOJI_MAX_LENGTH = 32;

const PICTO = '\\p{Extended_Pictographic}';
const PART = `(?:\\uFE0F|[\\u{1F3FB}-\\u{1F3FF}]|[\\u{E0020}-\\u{E007E}]|\\u200D${PICTO})*`;
const ONE = new RegExp(`^(?:${PICTO}${PART}\\u{E007F}?|\\p{Regional_Indicator}{2}|[#*0-9]\\uFE0F?\\u20E3)$`, 'u');

export const isReactionEmoji = (value: string): boolean => value.length <= EMOJI_MAX_LENGTH && ONE.test(value);
