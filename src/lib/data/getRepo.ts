// Composition root: picks the Repo for DATA_SOURCE. Server only.
import 'server-only';
import { dataSource } from '@/config/dataSource';
import { unpaidProfileId } from '@/lib/auth/viewAs';
import { hideGrants } from './hideGrants';
import type { Repo } from './repo';
import { createFakeRepo } from './fake/fakeRepo';
import { seedDb } from './fake/seed';
import { seedFiddle } from './fake/seedFiddle';
import { seedPhotos } from './fake/seedPhotos';
import { seedSite } from './fake/seedSite';
import { adminClient } from '@/lib/supabase/admin';
import { createSupabaseRepo } from '@/lib/supabase/repo';
import { userClient } from '@/lib/supabase/server';

// globalThis keeps one fake DB across HMR reloads in dev.
const holder = globalThis as typeof globalThis & { __masterclassFakeRepo?: Repo };

function fakeRepo(): Repo {
  holder.__masterclassFakeRepo ??= createFakeRepo(seedPhotos(seedFiddle(seedSite(seedDb()))));
  return holder.__masterclassFakeRepo;
}

/** Repo as the signed-in user (RLS applies). Default for pages, actions and route handlers. */
export function getRepo(): Repo {
  switch (dataSource()) {
    case 'fake':
      return hideGrants(fakeRepo(), unpaidProfileId);
    case 'supabase':
      return hideGrants(createSupabaseRepo({ db: userClient, admin: adminClient }), unpaidProfileId);
  }
}

/**
 * Repo with the secret key (bypasses RLS). Only for system paths with no user session:
 * proxy host lookup, payment webhooks, guest checkout fulfil, claim, OAuth callbacks,
 * club emails (addresses and counts, reminder cron, unsubscribe link), ending paid club memberships (G44), and what visitors may read of the public community (G40, only through community/api/visitor.ts).
 */
export function getServiceRepo(): Repo {
  switch (dataSource()) {
    case 'fake':
      return fakeRepo();
    case 'supabase':
      return createSupabaseRepo({ db: async () => adminClient(), admin: adminClient });
  }
}
