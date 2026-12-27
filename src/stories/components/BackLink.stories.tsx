import preview from '#storybook/preview';
import { BackLink } from '@/components/ui/links';

const meta = preview.meta({ title: 'Components/Links/Back link', component: BackLink, tags: ['autodocs'] });

export const Default = meta.story({ args: { href: '/programs', children: 'Programs' } });
