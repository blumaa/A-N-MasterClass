import preview from '#storybook/preview';
import { LinkRow } from '@/components/ui/links';

const meta = preview.meta({ title: 'Components/Links/Link row', component: LinkRow, tags: ['autodocs'] });

export const WithDescription = meta.story({ args: { href: '/programs/first-steps', title: 'First steps', description: '4 lessons' } });
export const TitleOnly = meta.story({ args: { href: '/programs/first-steps', title: 'First steps' } });
