import { expect, it } from 'vitest';
import { createFakeRepo } from '@/lib/data/fake/fakeRepo';
import { seedDb } from '@/lib/data/fake/seed';
import { newSpaceMails } from './newSpaceMail';

it('writes to the platform owners only, with a link to the space', async () => {
  const mails = await newSpaceMails(createFakeRepo(seedDb()), 'https://platform.example', {
    name: 'Breath', slug: 'breath', organization: 'Discover', by: 'Natasha',
  });
  expect(mails.map((m) => m.to)).toEqual(['platform@example.test']);
  expect(mails[0].text).toContain('Natasha made it in Discover');
  expect(mails[0].text).toContain('https://platform.example/admin/spaces/breath');
});
