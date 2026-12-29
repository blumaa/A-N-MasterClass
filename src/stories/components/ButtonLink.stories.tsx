import preview from '#storybook/preview';
import { ButtonLink } from '@/components/ui/links';

const meta = preview.meta({ title: 'Components/Links/Button link', component: ButtonLink, tags: ['autodocs'] });

export const Primary = meta.story({ args: { href: '/programs', children: 'See programs' } });
export const Secondary = meta.story({ args: { href: '/programs', variant: 'secondary', children: 'See programs' } });
export const Ghost = meta.story({ args: { href: '/programs', variant: 'ghost', children: 'See programs' } });
