import { describe, expect, it } from 'vitest';
import { isReactionEmoji } from './emoji';

describe('isReactionEmoji', () => {
  it.each(['👍', '❤️', '🔥', '🙏🏽', '👨‍👩‍👧', '🇩🇪', '1️⃣', '🏴󠁧󠁢󠁥󠁮󠁧󠁿', '©️'])('accepts %s', (v) => {
    expect(isReactionEmoji(v)).toBe(true);
  });

  it.each(['', 'a', '1', 'hi', '👍👍', '👍 ', '<b>', '👍a', ' ', '👍‍', '👨‍'.repeat(20)])('refuses %j', (v) => {
    expect(isReactionEmoji(v)).toBe(false);
  });
});
