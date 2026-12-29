import preview from '#storybook/preview';
import { AuthPanel } from '@/features/auth/components/AuthPanel';
import { SignInForm } from '@/features/auth/components/SignInForm';

const meta = preview.meta({ title: 'Components/Sign in/Sign-in form', component: SignInForm, tags: ['autodocs'] });

export const Default = meta.story({
  args: { action: async () => null, forgotHref: '/forgot' },
  render: (args) => (
    <AuthPanel title="Sign in">
      <SignInForm {...args} />
    </AuthPanel>
  ),
});
