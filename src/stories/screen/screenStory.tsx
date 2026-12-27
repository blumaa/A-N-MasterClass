// Shared story settings of every screen: sample data back to the start, the person signed in, the
// address known to the app, then the page loaded.
import { cookies, headers } from '@storybook/nextjs-vite/headers.mock';
import type { ReactNode } from 'react';
import { createFakeRepo } from '@/lib/data/fake/fakeRepo';
import { seedDb } from '@/lib/data/fake/seed';
import { seedFiddle } from '@/lib/data/fake/seedFiddle';
import { seedSample } from '@/lib/data/fake/seedSample';
import { seedSite } from '@/lib/data/fake/seedSite';
import { loadScreen, type ScreenProps } from './Screen';

const PERSON_COOKIE = 'mc_dev_profile';

type Data = { __masterclassFakeRepo?: unknown };

async function screenLoader({ args }: { args: ScreenProps }): Promise<{ screen: ReactNode }> {
  (globalThis as Data).__masterclassFakeRepo = createFakeRepo(seedSample(seedFiddle(seedSite(seedDb()))));
  headers().set('host', new URL(args.url).host);
  const jar = cookies();
  if (args.as) jar.set(PERSON_COOKIE, args.as);
  else jar.delete(PERSON_COOKIE);
  return { screen: await loadScreen(args.url) };
}

export const screenMeta = {
  parameters: { layout: 'fullscreen' as const },
  loaders: [screenLoader],
  render: (_: ScreenProps, { loaded }: { loaded: Record<string, unknown> }) => <>{loaded.screen as ReactNode}</>,
};

/** A screen by its address and who looks at it. */
export function screen(url: string, as: string | null = null) {
  const { pathname, searchParams } = new URL(url);
  return { args: { url, as }, parameters: { nextjs: { navigation: { pathname, query: Object.fromEntries(searchParams) } } } };
}
