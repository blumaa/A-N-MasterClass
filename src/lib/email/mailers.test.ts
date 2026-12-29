import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { FakeRepo } from '@/lib/data/fake/fakeRepo';
import { FIDDLE_IDS } from '@/lib/data/fake/seedFiddle';
import { SEED_IDS } from '@/lib/data/fake/seed';
import { getServiceRepo } from '@/lib/data/getRepo';
import { mailConnected, mailerFor } from './mailers';
import { clearOutbox, outbox } from './outbox';
import { openMailbox } from './smtpServer';

vi.mock('server-only', () => ({}));
vi.mock('./smtpServer', () => ({ openMailbox: vi.fn(() => ({ send: vi.fn(), verify: vi.fn(), close: vi.fn() })) }));
const source = vi.hoisted(() => ({ value: 'fake' }));
vi.mock('@/config/dataSource', async (original) => ({ ...(await original<object>()), dataSource: () => source.value }));
const repo = vi.hoisted(() => ({ fake: null as unknown }));
vi.mock('@/lib/data/getRepo', async () => {
  const { createFakeRepo } = await import('@/lib/data/fake/fakeRepo');
  const { seedDb } = await import('@/lib/data/fake/seed');
  const { seedFiddle } = await import('@/lib/data/fake/seedFiddle');
  repo.fake = createFakeRepo(seedFiddle(seedDb()));
  return { getServiceRepo: () => repo.fake };
});

const mail = { fromName: 'X', to: 'a@example.test', subject: 'S', text: 'T', html: 'T' };

beforeEach(() => {
  source.value = 'fake';
  clearOutbox();
  vi.mocked(openMailbox).mockClear();
});

describe('sender of an organization', () => {
  it('sample data: lands in the outbox, from the mailbox of that organization', async () => {
    await (await mailerFor(SEED_IDS.hub))?.(mail);
    await (await mailerFor(FIDDLE_IDS.organization))?.(mail);
    expect(outbox().map((m) => m.from)).toEqual(['fiddle-mail@example.test', 'discover-mail@example.test']);
  });

  it('no mailbox: null', async () => {
    const other = await getServiceRepo().createOrganization({ slug: 'other', name: 'Other' });
    expect(await mailerFor(other)).toBeNull();
    expect([await mailConnected(other), await mailConnected(SEED_IDS.hub)]).toEqual([false, true]);
  });

  it('real: one open connection per mailbox, a new one after the mailbox changed', async () => {
    source.value = 'supabase';
    const first = await mailerFor(SEED_IDS.hub);
    expect(await mailerFor(SEED_IDS.hub)).toBe(first);
    await mailerFor(FIDDLE_IDS.organization);
    expect(vi.mocked(openMailbox).mock.calls.map(([box]) => box.address)).toEqual(['discover-mail@example.test', 'fiddle-mail@example.test']);
    const row = (repo.fake as FakeRepo).db.organizationMail.find((m) => m.organizationId === SEED_IDS.hub)!;
    row.updatedAt = new Date(row.updatedAt.getTime() + 1000);
    expect(await mailerFor(SEED_IDS.hub)).not.toBe(first);
    expect(vi.mocked(openMailbox).mock.results[0]!.value.close).toHaveBeenCalledOnce();
  });
});
