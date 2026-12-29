import { beforeEach, describe, expect, it } from 'vitest';
import { resolveViewer } from '@/lib/auth/viewer';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import { RESOURCE_MAX_BYTES } from './fileStore';
import { createFakeFileStore } from './fileStore';
import { SITE_IMAGE_MAX_BYTES } from './siteImages';
import { requestUpload, type UploadRequest } from './requestUpload';

const NOW = new Date('2026-11-10T12:00:00Z');
let repo: FakeRepo;

beforeEach(() => {
  repo = createFakeRepo(seedDb(NOW));
});

const DOC: UploadRequest = { kind: 'document', fileName: 'Hip Harness.pdf', sizeBytes: 900 };
const AUDIO: UploadRequest = { kind: 'audio', fileName: 'Talk.mp3', sizeBytes: 900 };

const ask = async (req: UploadRequest, who: string | null = SEED_IDS.assistant, space = 'alexander') =>
  requestUpload(createFakeFileStore(), (await resolveViewer(repo, space, who))!, req, () => 'u1');

describe('requestUpload', () => {
  it('signs a document into the content library of the space (G35)', async () => {
    const r = await ask(DOC);
    expect(r).toMatchObject({ ok: true, path: `${SEED_IDS.alexander}/library/u1-hip-harness.pdf` });
    expect(r.ok && new URL(r.uploadUrl).pathname).toContain('/upload/resources/');
    expect(await ask(DOC, SEED_IDS.student)).toMatchObject({ ok: false });
  });

  it('signs audio into the library: MP3, M4A (phone recordings), WAV', async () => {
    for (const fileName of ['a.m4a', 'b.WAV']) expect(await ask({ ...AUDIO, fileName })).toMatchObject({ ok: true });
    expect(await ask(AUDIO)).toMatchObject({ ok: true, path: `${SEED_IDS.alexander}/library/u1-talk.mp3` });
  });

  it('signs a picture into the library, images only', async () => {
    const JPG: UploadRequest = { kind: 'picture', fileName: 'Tie.JPG', sizeBytes: 900 };
    expect(await ask(JPG)).toMatchObject({ ok: true, path: `${SEED_IDS.alexander}/library/u1-tie.jpg` });
    expect(await ask({ ...JPG, fileName: 'notes.pdf' })).toEqual({ ok: false, message: 'Use a JPG, PNG or WebP image.' });
    expect(await ask({ ...JPG, sizeBytes: SITE_IMAGE_MAX_BYTES + 1 })).toMatchObject({ ok: false, message: expect.stringContaining('too large') });
    expect(await ask(JPG, SEED_IDS.student)).toMatchObject({ ok: false });
  });

  it('refuses viewers without products.edit', async () => {
    expect(await ask(DOC, SEED_IDS.student)).toMatchObject({ ok: false });
    expect(await ask(DOC, null)).toMatchObject({ ok: false });
  });

  it('checks size and the audio types', async () => {
    expect(await ask({ ...DOC, sizeBytes: 0 })).toMatchObject({ ok: false, message: 'The file is empty.' });
    expect(await ask({ ...AUDIO, sizeBytes: RESOURCE_MAX_BYTES + 1 })).toMatchObject({ ok: false, message: expect.stringContaining('too large') });
    expect(await ask({ ...AUDIO, fileName: 'ep.ogg' })).toEqual({ ok: false, message: 'Audio must be an MP3, M4A or WAV file.' });
  });

  it('rejects a malformed request (action arguments are untrusted)', async () => {
    expect(await ask({ ...DOC, kind: 'community' as never })).toMatchObject({ ok: false });
    expect(await ask({ ...DOC, sizeBytes: 1.5 })).toMatchObject({ ok: false });
    expect(await ask({ ...DOC, fileName: 7 as never })).toMatchObject({ ok: false });
  });
});
