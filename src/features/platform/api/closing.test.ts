import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import { seedFiddle } from '@/lib/data/fake/seedFiddle';
import type { OrganizationClosing, Subscription } from '@/lib/data/types';
import type { Mail } from '@/lib/email/mail';
import { closingLeft, closingMail, closingState, continueClosing, runClosingCommand, type ClosingDeps } from './closing';

const HUB = SEED_IDS.hub;
let repo: FakeRepo;
let closing: OrganizationClosing;
let sent: Mail[];
let now: Date;

const sub = (id: string, spaceId: string): Subscription => ({ ...({} as Subscription), id, spaceId, status: 'active' });
const deps = (over: Partial<ClosingDeps> = {}): ClosingDeps => ({
  stop: async ({ id }) => void (repo.db.subscriptions.find((s) => s.id === id)!.status = 'cancelled'),
  mailer: async () => async (mail) => void sent.push(mail),
  name: 'Discover Kinbaku',
  address: 'https://discover.test',
  ...over,
});

beforeEach(async () => {
  vi.spyOn(console, 'error').mockReset();
  sent = [];
  now = new Date();
  repo = createFakeRepo(seedFiddle(seedDb(now), now));
  repo.db.subscriptions = [sub('one', SEED_IDS.alexander), sub('two', SEED_IDS.natasha), sub('elsewhere', 'other')];
  await repo.closeOrganization(HUB);
  closing = (await repo.organizationClosing(HUB))!;
});

describe('closingMail', () => {
  it('names the end date, never the platform', () => {
    const mail = closingMail({ name: 'Discover Kinbaku', address: null }, new Date('2027-03-27T10:00:00Z'), 'kim@example.test');
    expect(mail).toMatchObject({ fromName: 'Discover Kinbaku', to: 'kim@example.test', subject: 'Discover Kinbaku closes on March 27, 2027' });
    expect(mail.text).toContain('stays open until March 27, 2027');
    expect(mail.html).not.toContain('alt-mond-isch');
  });
});

describe('continueClosing', () => {
  it('stops every running subscription of its own spaces and tells every member once', async () => {
    const people = repo.db.personProfiles.filter((p) => p.organizationId === HUB).length;
    expect(await closingLeft(repo, HUB)).toEqual({ running: 2, untold: people });
    expect(await continueClosing(repo, closing, deps(), now)).toEqual({ running: 0, untold: 0 });
    expect(sent).toHaveLength(people);
    expect(repo.db.subscriptions.map((s) => s.status)).toEqual(['cancelled', 'cancelled', 'active']);
    await continueClosing(repo, closing, deps(), now);
    expect(sent).toHaveLength(people);
  });

  it('one failure stops nothing else and is tried again next time', async () => {
    const all = deps();
    const stop: ClosingDeps['stop'] = async (s, at) => {
      if (s.id === 'one') throw new Error('PayPal is down');
      await all.stop(s, at);
    };
    let first = true;
    const mailer = async (mail: Mail) => {
      if (first) {
        first = false;
        throw new Error('refused');
      }
      sent.push(mail);
    };
    expect(await continueClosing(repo, closing, deps({ stop, mailer: async () => mailer }), now)).toEqual({ running: 1, untold: 1 });
    expect(await continueClosing(repo, closing, all, now)).toEqual({ running: 0, untold: 0 });
    expect(new Set(sent.map((m) => m.to)).size).toBe(sent.length);
  });

  it('without a mailbox the charges still stop and people wait', async () => {
    const left = await continueClosing(repo, closing, deps({ mailer: async () => null }), now);
    expect(left.running).toBe(0);
    expect(left.untold).toBeGreaterThan(0);
  });

  it('after the end date nobody is told "until"', async () => {
    await continueClosing(repo, closing, deps(), closing.accessUntil);
    expect(sent).toEqual([]);
  });
});

describe('runClosingCommand', () => {
  const FIDDLE = 'old-time-fiddle';
  const finish = vi.fn(async () => undefined);
  beforeEach(() => finish.mockClear());

  it('closes, then finishes', async () => {
    expect(await runClosingCommand(repo, { op: 'closeOrganization', slug: FIDDLE }, finish)).toEqual({ ok: true, slug: FIDDLE });
    const hub = (await repo.spaceBySlug(FIDDLE))!;
    expect(finish).toHaveBeenCalledWith(await repo.organizationClosing(hub.id));
    expect(await closingState(repo, hub.id, new Date())).toMatchObject({ ended: false, left: { running: 0 } });
  });

  it('trying again on an open organization, or on a space, does nothing', async () => {
    for (const slug of [FIDDLE, 'alexander', 'nobody']) {
      expect(await runClosingCommand(repo, { op: 'continueClosing', slug }, finish)).toEqual({ ok: false, error: 'not_found' });
    }
    expect(finish).not.toHaveBeenCalled();
  });

  it('not deleted while members have access', async () => {
    const result = await runClosingCommand(repo, { op: 'deleteOrganization', slug: 'discover' }, finish);
    expect(result).toMatchObject({ ok: false, message: 'Members still have access. Delete it after the end date.' });
  });
});
