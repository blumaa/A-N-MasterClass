import preview from '#storybook/preview';
import { SpaceMenu } from '@/components/SpaceMenu/SpaceMenu';

const meta = preview.meta({ title: 'Components/Page parts/Space menu', component: SpaceMenu, tags: ['autodocs'] });

const links = [
  { label: 'Blog', href: '/blog' },
  { label: 'Programs', href: '/#offers', under: '/programs' },
  { label: 'Clubs', href: '/clubs' },
  { label: 'Library', href: '/library' },
];

export const Default = meta.story({ args: { name: 'Alexander', links } });
export const NothingPublishedYet = meta.story({ args: { name: 'Alexander', links: [] } });
/** Space and organization on one address (G55): the row above has the name already. */
export const NameAbove = meta.story({ args: { name: 'Fiddle', links, nameAbove: true } });
