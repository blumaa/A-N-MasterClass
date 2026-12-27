import { beforeEach, describe, expect, it } from 'vitest';
import { claimAccount } from '@/lib/auth/claimAccount';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import { FIDDLE_IDS, seedFiddle } from '@/lib/data/fake/seedFiddle';
import { joinMail, resetMail } from './accountEmails';

const NOW = new Date('2026-12-27T12:00:00Z');
const later = (ms: number) => new Date(NOW.getTime() + ms);
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const site = { spaceId: SEED_IDS.hub, name: 'Discover', origin: 'https://discover.example' };
const other = { spaceId: FIDDLE_IDS.organization, name: 'Old-Time Fiddle', origin: 'https://fiddle.example' };
const platform = { spaceId: null, name: 'Platform', origin: 'https://platform.example' };

let repo: FakeRepo;
let known: string;
beforeEach(async () => {
  repo = createFakeRepo(seedFiddle(seedDb(NOW)));
  known = (await repo.profile(SEED_IDS.student))!.email;
});
const tokenIn = (text: string) => /claim\/([\w-]+)/.exec(text)?.[1] ?? '';

describe('joinMail', () => {
  it('new email: makes the login, and the link opens it on this site only, for 24 hours', async () => {
    const mail = await joinMail(repo, site, 'new@example.test', '/clubs/x', NOW);
    expect(mail).toMatchObject({ fromName: 'Discover', to: 'new@example.test', subject: 'Finish joining Discover' });
    expect(mail!.text).toMatch(/https:\/\/discover\.example\/claim\/[\w-]+\?next=%2Fclubs%2Fx/);
    const { id } = (await repo.profileByEmail('new@example.test'))!;
    const token = tokenIn(mail!.text);
    expect(await claimAccount(repo, FIDDLE_IDS.organization, token, NOW)).toBeNull();
    expect(await claimAccount(repo, SEED_IDS.hub, token, later(25 * HOUR))).toBeNull();
    expect(await claimAccount(repo, SEED_IDS.hub, token, later(23 * HOUR))).toBe(id);
  });

  it('new email is no member until it has a name', async () => {
    await joinMail(repo, site, 'new@example.test', null, NOW);
    const { id } = (await repo.profileByEmail('new@example.test'))!;
    expect(await repo.personProfile(SEED_IDS.hub, id)).toBeNull();
  });

  it('known email: says so by email, offers sign in and a new password, names no other site', async () => {
    const mail = await joinMail(repo, other, known, '/clubs/x', NOW);
    expect(mail!.subject).toBe('Your login for Old-Time Fiddle');
    expect(mail!.text).toContain('Sign in: https://fiddle.example/login?next=%2Fclubs%2Fx');
    expect(await claimAccount(repo, FIDDLE_IDS.organization, tokenIn(mail!.text), NOW)).toBe(SEED_IDS.student);
    expect(mail!.text + mail!.html).not.toMatch(/discover/i);
  });

  it('one email per person and site within five minutes', async () => {
    expect(await joinMail(repo, site, known, null, NOW)).not.toBeNull();
    expect(await joinMail(repo, site, known, null, later(4 * MINUTE))).toBeNull();
    expect(await resetMail(repo, site, known, null, later(4 * MINUTE))).toBeNull();
    expect(await joinMail(repo, other, known, null, later(4 * MINUTE))).not.toBeNull();
    expect(await joinMail(repo, site, known, null, later(6 * MINUTE))).not.toBeNull();
  });
});

describe('resetMail', () => {
  it('sends a link to a known email and nothing to an unknown one', async () => {
    const mail = await resetMail(repo, site, known, null, NOW);
    expect(mail!.subject).toBe('Set a new password for Discover');
    expect(await claimAccount(repo, SEED_IDS.hub, tokenIn(mail!.text), NOW)).toBe(SEED_IDS.student);
    expect(await resetMail(repo, site, 'nobody@example.test', null, NOW)).toBeNull();
    expect(await repo.profileByEmail('nobody@example.test')).toBeNull();
  });

  it('platform: its admins only', async () => {
    const admin = (await repo.profile(SEED_IDS.platformAdmin))!.email;
    expect(await resetMail(repo, platform, known, null, NOW)).toBeNull();
    const mail = await resetMail(repo, platform, admin, null, NOW);
    expect(mail!.text).toContain('https://platform.example/');
    expect(await claimAccount(repo, null, tokenIn(mail!.text), NOW)).toBe(SEED_IDS.platformAdmin);
  });
});
