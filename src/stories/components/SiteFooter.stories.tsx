import preview from '#storybook/preview';
import { SiteFooter } from '@/features/site/components/SiteFooter';
import { NAV } from './sample';

const meta = preview.meta({ title: 'Components/Page parts/Site footer', component: SiteFooter, tags: ['autodocs'] });

export const Default = meta.story({ args: { spaceName: 'Sample space', links: NAV, legal: [{ label: 'Privacy', href: '/privacy' }] } });
