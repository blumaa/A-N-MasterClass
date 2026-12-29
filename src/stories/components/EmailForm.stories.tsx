import preview from '#storybook/preview';
import { EmailForm } from '@/features/auth/components/EmailForm';

const meta = preview.meta({ title: 'Components/Sign in/EmailForm', component: EmailForm, tags: ['autodocs'] });

export const Join = meta.story({
  args: { submit: 'Join free', action: async () => ({ sent: 'We sent a link to ana@example.test. Open it to finish joining.' }) },
});
export const Refused = meta.story({ args: { submit: 'Join free', action: async () => ({ message: 'Joining opens soon. Please come back later.' }) } });
