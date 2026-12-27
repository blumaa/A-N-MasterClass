'use client';
// Every screen is a whole page of the app: start only a few at a time, the ones in view first.
import { useCallback, useState } from 'react';

const AT_ONCE = 4;

export const nextToLoad = (wanted: readonly string[], started: ReadonlySet<string>, ready: ReadonlySet<string>, atOnce = AT_ONCE): string[] =>
  wanted.filter((id) => !started.has(id)).slice(0, Math.max(0, atOnce - (started.size - ready.size)));

/** `started` = screens to draw. A started screen stays, so moving back shows it at once. */
export function useLoadQueue(wanted: readonly string[]) {
  const [started, setStarted] = useState<ReadonlySet<string>>(new Set());
  const [ready, setReady] = useState<ReadonlySet<string>>(new Set());
  const next = nextToLoad(wanted, started, ready);
  // During render, not in an effect: React redraws at once with the new set, which leaves nothing to start.
  if (next.length) setStarted(new Set([...started, ...next]));

  const onReady = useCallback((id: string) => setReady((r) => (r.has(id) ? r : new Set(r).add(id))), []);
  return { started, onReady };
}
