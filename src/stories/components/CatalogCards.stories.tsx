import preview from '#storybook/preview';
import { CatalogCards } from '@/features/platform/components/CatalogCards';
import { catalogItem } from './sample';

const meta = preview.meta({ title: 'Components/Content/Catalog cards', component: CatalogCards, tags: ['autodocs'] });

export const Mixed = meta.story({ args: { 
    label: 'Everything',
    mixed: true,
    items: [
      catalogItem(),
      catalogItem({ id: 'prod-2', kind: 'club', title: 'Book club', subtitle: 'Every other Thursday', price: 'Free' }),
      catalogItem({ id: 'prod-3', kind: 'coaching', title: 'Private coaching', subtitle: null, price: '€90.00', owned: true }),
    ],
   } });
