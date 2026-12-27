import preview from '#storybook/preview';
import { OrganizationSpaces } from '@/features/platform/components/OrganizationSpaces';
import { space } from './sample';

const meta = preview.meta({ title: 'Components/Studio/Organization spaces', component: OrganizationSpaces, tags: ['autodocs'] });

export const Default = meta.story({
  args: {
    canCreate: true,
    spaces: [
      { space: space(), address: 'https://rope-evenings.example.com', own: true },
      { space: space({ id: 'space-2', slug: 'rope-days', name: 'Rope days', status: 'draft' }), address: null, own: true },
      { space: space({ id: 'space-3', slug: 'quiet-hour', name: 'Quiet hour' }), address: 'https://quiet-hour.example.com', own: false },
    ],
  },
});
export const PlatformOwner = meta.story({ args: { canCreate: false, spaces: [] } });
