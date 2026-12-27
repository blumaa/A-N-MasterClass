import preview from '#storybook/preview';
import { OwnFrontPage } from '@/features/platform/components/OwnFrontPage';
import { product } from './sample';

const meta = preview.meta({ title: 'Components/Studio/Own front page part', component: OwnFrontPage, tags: ['autodocs'] });

export const Default = meta.story({
  args: {
    text: 'Calm rope classes for beginners.',
    products: [product(), product({ id: 'prod-2', kind: 'club', title: 'Book club', onFrontPage: false })],
  },
});
export const NothingPublished = meta.story({ args: { text: null, products: [] } });
