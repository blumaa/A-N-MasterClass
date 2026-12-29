import { describe, expect, it, vi } from 'vitest';
import { runCron } from './runCron';

const SECRET = 'a'.repeat(32);

describe('runCron', () => {
  it('runs the job for the bearer secret and reports counts', async () => {
    const job = vi.fn(async () => ({ queued: 2, removed: 5 }));
    const res = await runCron(`Bearer ${SECRET}`, SECRET, job);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ queued: 2, removed: 5 });
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('refuses without the secret, or when none is set', async () => {
    const job = vi.fn(async () => ({ queued: 0, removed: 0 }));
    expect((await runCron('Bearer nope', SECRET, job)).status).toBe(401);
    expect((await runCron(null, null, job)).status).toBe(401);
    expect(job).not.toHaveBeenCalled();
  });
});
