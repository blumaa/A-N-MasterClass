import preview from '#storybook/preview';
import { OfferPanel } from '@/features/platform/components/OfferPanel';
import { catalogItem } from './sample';

const meta = preview.meta({ title: 'Components/Content/Offer panel', component: OfferPanel, tags: ['autodocs'] });

export const ToBuy = meta.story({ args: { offer: catalogItem(), gain: 'the whole program' } });
export const NothingForSale = meta.story({ args: { offer: null, gain: 'the whole program' } });
