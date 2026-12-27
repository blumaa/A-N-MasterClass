import { describe, expect, it } from 'vitest';
import { createFakeRepo } from './fake/fakeRepo';
import { SEED_IDS, seedDb } from './fake/seed';
import { firstName, joinOrganization, organizationNames } from './names';

describe('organizationNames', () => {
  it('names everyone of the organization, also who is not on the space', async () => {
    const repo = createFakeRepo(seedDb(new Date('2026-12-24T12:00:00Z')));
    const names = await organizationNames(repo, (await repo.spaceById(SEED_IDS.natasha))!);
    expect(names.get(SEED_IDS.student)).toBe('Robin (student)');
    expect(names.get(SEED_IDS.assistant)).toBe('Sam (assistant)');
  });
});

describe('joinOrganization', () => {
  it('names a person once per organization, never by a whole email address', async () => {
    const repo = createFakeRepo(seedDb(new Date('2026-12-24T12:00:00Z')));
    const other = await repo.createOrganization({ slug: 'folk', name: 'Folk' });
    await joinOrganization(repo, other, { id: SEED_IDS.student, displayName: 'student@example.test' });
    await joinOrganization(repo, other, { id: SEED_IDS.student, displayName: 'Later' });
    expect((await repo.personProfile(other, SEED_IDS.student))?.displayName).toBe('student');
    expect((await repo.personProfile(SEED_IDS.hub, SEED_IDS.student))?.displayName).toBe('Robin (student)');
  });
});

describe('firstName', () => {
  it('keeps the first word; never an email address', () => {
    expect(firstName('  Ada  Lovelace ')).toBe('Ada');
    expect(firstName('ada@example.com')).toBe('Member');
    expect(firstName(' ')).toBe('Member');
  });
});
