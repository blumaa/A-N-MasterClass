import preview from '#storybook/preview';
import { NameForm } from '@/features/account/components/NameForm';

const meta = preview.meta({ title: 'Components/Sign in/NameForm', component: NameForm, tags: ['autodocs'] });

export const Empty = meta.story({ args: { action: async () => null, next: '/home' } });
