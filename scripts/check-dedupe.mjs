#!/usr/bin/env node
/**
 * Page data loads once per request. generateMetadata and the page both call the loader; without
 * React cache() every query runs twice (Next docs: "Memoizing data requests").
 * - file with generateMetadata + a local `async function load*`: file must use cache().
 * - `export async function load*` (loader shared across files): must be `export const x = cache(...)`.
 */
import { findLines, read, rel, report, scan } from './lib/gate.mjs';
import { roots } from './lib/args.mjs';

const files = scan(roots(['src/app']));
const LOCAL_LOAD = /^async function load\w*\(/;
const EXPORTED_LOAD = /^export async function load\w*\(/;

const violations = [];
for (const file of files) {
  const text = read(file);
  const hits = findLines(text, (l) => EXPORTED_LOAD.test(l) && 'exported loader without cache()');
  if (text.includes('generateMetadata') && !/\bcache\(/.test(text)) {
    hits.push(...findLines(text, (l) => LOCAL_LOAD.test(l) && 'loader shared by generateMetadata and page without cache()'));
  }
  for (const hit of hits) violations.push({ file: rel(file), ...hit });
}

report({
  name: 'page loaders deduped per request',
  violations,
  scanned: files.length,
  ok: 'page loaders run once per request',
  fix: "wrap the loader in React cache() with string args: const loadBy = cache(async (space: string, id: string) => ...).",
});
