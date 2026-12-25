// How often library items are used. A holder counts once, even when it holds the item twice.
import type { ContentUse } from '@/lib/data/types';

/** Number of steps, lessons or programs that hold each item, by item id. Unused items are left out. */
export function countUses(uses: readonly ContentUse[]): Record<string, number> {
  const holders = new Map<string, Set<string>>();
  for (const u of uses) holders.set(u.itemId, (holders.get(u.itemId) ?? new Set()).add(u.holderId));
  return Object.fromEntries([...holders].map(([id, set]) => [id, set.size]));
}
