import preview from '#storybook/preview';
import { OrderSummary } from '@/features/checkout/components/OrderSummary';

const meta = preview.meta({ title: 'Components/Selling/Order summary', component: OrderSummary, tags: ['autodocs'] });

export const Default = meta.story({ args: { currency: 'EUR', locale: 'en', totalCents: 6400, lines: [{ label: 'First steps', cents: 4900 }, { label: 'Practice sheets', cents: 1500 }] } });
