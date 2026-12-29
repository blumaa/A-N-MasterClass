import preview from '#storybook/preview';
import { SetPasswordForm } from '@/features/auth/components/SetPasswordForm';

const meta = preview.meta({ title: 'Components/Sign in/Choose a password', component: SetPasswordForm, tags: ['autodocs'] });

export const Default = meta.story({ args: { action: async () => null } });
