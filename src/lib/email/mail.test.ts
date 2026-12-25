import { expect, it, vi } from 'vitest';
import { sendAll, type Mail } from './mail';

const to = (n: number): Mail => ({ fromName: 'F', to: `p${n}@example.test`, subject: 'S', text: 'T', html: 'H' });

it('counts refusals, sends the rest, keeps addresses out of the log', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  const send = vi.fn(async (m: Mail) => {
    if (m.to === 'p3@example.test') throw Object.assign(new Error('550 p3@example.test unknown'), { responseCode: 550 });
  });
  expect(await sendAll(Array.from({ length: 120 }, (_, i) => to(i)), send)).toEqual({ sent: 119, failed: 1 });
  expect(send).toHaveBeenCalledTimes(120);
  expect(JSON.stringify(log.mock.calls)).not.toContain('p3@');
  log.mockRestore();
});

it('nobody: nothing sent', async () => {
  expect(await sendAll([], vi.fn())).toEqual({ sent: 0, failed: 0 });
});
