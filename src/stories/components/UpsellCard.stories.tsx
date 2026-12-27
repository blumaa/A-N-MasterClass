import preview from '#storybook/preview';
import { UpsellCard } from '@/features/checkout/components/UpsellCard';

const meta = preview.meta({ title: 'Components/Selling/Extra offer', component: UpsellCard, tags: ['autodocs'] });

export const Default = meta.story({ args: { locale: 'en', declineHref: '/programs', upsell: { slug: 'floor-work', title: 'Floor work', description: 'Six more lessons', priceCents: 7900, currency: 'EUR' } } });
