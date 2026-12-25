import { describe, expect, it, vi } from 'vitest';
import { gmailSender, type SendRaw } from './gmail';
import type { Mail } from './mail';

const mail: Mail = { fromName: 'Fiddle', to: 'a@example.test', subject: 'Hi', text: 'T', html: '<p>T</p>' };
const smtpError = (responseCode: number) => Object.assign(new Error(`smtp ${responseCode}`), { responseCode });

function setup(...results: (Error | null)[]) {
  const raw = vi.fn<SendRaw>(async () => {
    const next = results.shift();
    if (next) throw next;
  });
  const wait = vi.fn(async () => {});
  return { raw, wait, send: gmailSender('box@example.test', raw, wait) };
}

describe('gmailSender', () => {
  it('sender name + mailbox, one recipient, no unsubscribe headers unless given', async () => {
    const { raw, send } = setup();
    await send(mail);
    expect(raw).toHaveBeenCalledExactlyOnceWith({
      from: { name: 'Fiddle', address: 'box@example.test' },
      to: { name: '', address: 'a@example.test' },
      subject: 'Hi',
      text: 'T',
      html: '<p>T</p>',
      headers: {},
    });
  });

  it('one-click unsubscribe headers', async () => {
    const { raw, send } = setup();
    await send({ ...mail, unsubscribeUrl: 'https://x.test/off' });
    expect(raw.mock.calls[0]![0].headers).toEqual({
      'List-Unsubscribe': '<https://x.test/off>',
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    });
  });

  it('temporary refusal (4xx): waits longer each time, three tries', async () => {
    const ok = setup(smtpError(421), smtpError(450));
    await ok.send(mail);
    expect(ok.wait.mock.calls).toEqual([[2000], [4000]]);
    const never = setup(smtpError(421), smtpError(421), smtpError(421));
    await expect(never.send(mail)).rejects.toThrow('smtp 421');
    expect(never.raw).toHaveBeenCalledTimes(3);
  });

  it('final refusal (5xx) or a broken connection: no second try, so no double email', async () => {
    for (const error of [smtpError(550), new Error('socket closed')]) {
      const { raw, send } = setup(error);
      await expect(send(mail)).rejects.toThrow(error.message);
      expect(raw).toHaveBeenCalledTimes(1);
    }
  });
});
