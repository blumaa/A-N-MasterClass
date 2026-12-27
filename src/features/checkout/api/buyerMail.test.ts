import { expect, it } from 'vitest';
import { buyerMail } from './buyerMail';

it('the new buyer gets the link that opens the account, on the space they bought at', () => {
  const mail = buyerMail({ name: 'Alexander', origin: 'https://alexander.example' }, { email: 'ana@example.test', claimToken: 'tok' });
  expect(mail).toMatchObject({ fromName: 'Alexander', to: 'ana@example.test' });
  expect(mail.text).toContain('https://alexander.example/claim/tok');
});
