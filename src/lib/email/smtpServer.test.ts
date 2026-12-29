import nodemailer from 'nodemailer';
import { expect, it, vi } from 'vitest';
import { openMailbox } from './smtpServer';

vi.mock('nodemailer', () => ({ default: { createTransport: vi.fn(() => ({ sendMail: vi.fn(), verify: vi.fn(), close: vi.fn() })) } }));

const box = { host: 'smtp.example.test', address: 'a@example.test', password: 'pw' };
const options = () => vi.mocked(nodemailer.createTransport).mock.lastCall?.[0];

it('never sends a password over an unencrypted connection', () => {
  openMailbox({ ...box, port: 465 });
  expect(options()).toMatchObject({ host: 'smtp.example.test', port: 465, secure: true, auth: { user: 'a@example.test', pass: 'pw' } });
  openMailbox({ ...box, port: 587 });
  expect(options()).toMatchObject({ port: 587, secure: false, requireTLS: true });
});
