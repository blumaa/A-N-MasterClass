import preview from '#storybook/preview';
import { MailboxForm } from '@/features/platform/components/MailboxForm';

const meta = preview.meta({ title: 'Components/Studio/MailboxForm', component: MailboxForm, tags: ['autodocs'] });

export const NotConnected = meta.story({ args: { mail: null } });
export const Connected = meta.story({
  args: { mail: { organizationId: 'o', host: 'smtp.gmail.com', port: 465, address: 'hello@example.test', updatedAt: new Date('2026-12-01T10:00:00Z') } },
});
