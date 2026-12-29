import preview from '#storybook/preview';
import { AppNav } from '@/components/AppNav/AppNav';
import { NAV } from './sample';

const meta = preview.meta({ title: 'Components/Page parts/Side menu', component: AppNav, tags: ['autodocs'], parameters: { nextjs: { navigation: { pathname: '/programs' } } } });

export const Default = meta.story({ args: { label: 'Studio', items: NAV } });
