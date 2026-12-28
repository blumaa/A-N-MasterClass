// Closing an organization (G50) in the fake repo. Same rules as *_closing.sql; "platform owner only"
// is checked by the callers (the fake has no session).
import { isHubSpace } from '@/config/platform';
import { grantIsActive } from '../grants';
import { ConstraintError, MEMBERS_HAVE_ACCESS, NOT_AN_ORGANIZATION, ORGANIZATION_CLOSED, SUBSCRIPTIONS_RUNNING } from '../errors';
import { CLOSING_DAYS } from '../limits';
import type { Repo } from '../repo';
import type { Db } from './db';

type ClosingRepo = Pick<
  Repo,
  'organizationClosing' | 'closings' | 'closeOrganization' | 'claimClosingNotices' | 'releaseClosingNotice' | 'untoldPeople' | 'runningSubscriptions' | 'organizationPeople' | 'deleteOrganization'
>;

const DAY_MS = 86_400_000;
const closingOf = (db: Db, organizationId: string) => db.organizationClosings.find((c) => c.organizationId === organizationId);
const isRunning = (s: Db['subscriptions'][number]) => s.status === 'active' || s.status === 'past_due';

/** SQL: trigger spaces_closed. */
export function refuseClosed(db: Db, organizationId: string): void {
  if (closingOf(db, organizationId)) throw new ConstraintError(ORGANIZATION_CLOSED);
}

/** SQL: trigger person_profiles_closed. */
export function refuseNewcomer(db: Db, organizationId: string, profileId: string): void {
  if (!db.personProfiles.some((p) => p.organizationId === organizationId && p.profileId === profileId)) refuseClosed(db, organizationId);
}

/** SQL: trigger grants_closing_cap. */
export function capExpiry(db: Db, productId: string, expiresAt: Date | null): Date | null {
  const spaceId = db.products.find((p) => p.id === productId)?.spaceId;
  const until = closingOf(db, db.spaces.find((s) => s.id === spaceId)?.organizationId ?? '')?.accessUntil;
  return until && (!expiresAt || expiresAt > until) ? until : expiresAt;
}

/** Foreign keys with "on delete cascade": a row goes with any row it points to. */
function cascade(db: Db, removed: Set<string>): void {
  const tables = db as unknown as Record<string, Record<string, unknown>[]>;
  const dies = (row: Record<string, unknown>) => Object.entries(row).some(([key, v]) => /(^id|Id)$/.test(key) && removed.has(v as string));
  for (let before = -1; before !== removed.size; ) {
    before = removed.size;
    for (const [name, rows] of Object.entries(tables)) {
      const gone = rows.filter(dies);
      if (gone.length === 0) continue;
      for (const row of gone) if (typeof row.id === 'string') removed.add(row.id);
      tables[name] = rows.filter((row) => !dies(row));
    }
  }
}

export function createFakeClosingRepo(db: Db): ClosingRepo {
  const spaceIds = (organizationId: string) => new Set(db.spaces.filter((s) => s.organizationId === organizationId).map((s) => s.id));
  const untold = (organizationId: string) =>
    db.personProfiles.filter(
      (p) => p.organizationId === organizationId && !db.closingTold.some((t) => t.organizationId === organizationId && t.profileId === p.profileId),
    );

  return {
    organizationClosing: async (organizationId) => closingOf(db, organizationId) ?? null,
    closings: async () => [...db.organizationClosings],
    async closeOrganization(organizationId) {
      if (!db.spaces.some((s) => s.id === organizationId && isHubSpace(s))) throw new ConstraintError(NOT_AN_ORGANIZATION);
      refuseClosed(db, organizationId);
      const closedAt = new Date();
      const accessUntil = new Date(closedAt.getTime() + CLOSING_DAYS * DAY_MS);
      db.organizationClosings.push({ organizationId, closedAt, accessUntil });
      const inside = spaceIds(organizationId);
      const goods = new Set(db.products.filter((p) => inside.has(p.spaceId)).map((p) => p.id));
      const paying = new Set(db.subscriptions.filter(isRunning).map((s) => s.id));
      for (const g of db.grants) {
        if (!goods.has(g.productId) || !grantIsActive(g, closedAt)) continue;
        if (!g.expiresAt || g.expiresAt > accessUntil || paying.has(g.subscriptionId ?? '')) g.expiresAt = accessUntil;
      }
    },
    async claimClosingNotices(organizationId, limit) {
      if (!closingOf(db, organizationId)) return [];
      const next = untold(organizationId).slice(0, limit).map((p) => p.profileId);
      db.closingTold.push(...next.map((profileId) => ({ organizationId, profileId })));
      return next.flatMap((profileId) => db.profiles.filter((p) => p.id === profileId).map(({ email }) => ({ profileId, email })));
    },
    async releaseClosingNotice(organizationId, profileId) {
      db.closingTold = db.closingTold.filter((t) => t.organizationId !== organizationId || t.profileId !== profileId);
    },
    organizationPeople: async (organizationId) => {
      const emails = new Map(db.profiles.map((p) => [p.id, p.email]));
      return db.personProfiles
        .filter((p) => p.organizationId === organizationId)
        .map(({ profileId, displayName, bio, avatarPath }) => ({ profileId, displayName, bio, avatarPath, email: emails.get(profileId) ?? '' }))
        .sort((a, b) => a.displayName.localeCompare(b.displayName));
    },
    untoldPeople: async (organizationId) => untold(organizationId).length,
    async runningSubscriptions(organizationId) {
      const inside = spaceIds(organizationId);
      return db.subscriptions.filter((s) => inside.has(s.spaceId) && isRunning(s)).map((s) => ({ ...s }));
    },
    async deleteOrganization(organizationId) {
      const closing = closingOf(db, organizationId);
      if (!closing || closing.accessUntil > new Date()) throw new ConstraintError(MEMBERS_HAVE_ACCESS);
      const inside = spaceIds(organizationId);
      if (db.subscriptions.some((s) => inside.has(s.spaceId) && isRunning(s))) throw new ConstraintError(SUBSCRIPTIONS_RUNNING);
      const goods = new Set(db.products.filter((p) => inside.has(p.spaceId)).map((p) => p.id));
      // Posts stay where they were written, also in a group left behind in another organization.
      for (const g of db.accessGroups) {
        if (goods.has(g.communityId)) continue;
        if (inside.has(g.spaceId ?? '') || goods.has(g.clubId ?? '')) Object.assign(g, { spaceId: null, clubId: null });
      }
      cascade(db, inside);
    },
  };
}
