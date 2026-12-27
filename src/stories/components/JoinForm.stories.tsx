import preview from '#storybook/preview';
import { JoinForm } from '@/features/platform/components/JoinForm';

const meta = preview.meta({ title: 'Components/Sign in/Join form', component: JoinForm, tags: ['autodocs'] });

export const Default = meta.story({ args: { signInHref: '/login' } });
