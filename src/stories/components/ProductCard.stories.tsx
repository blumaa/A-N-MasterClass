import preview from '#storybook/preview';
import { ProductCard } from '@/components/ProductCard/ProductCard';
import { PublishStatusBadge } from '@/components/PublishStatusBadge/PublishStatusBadge';

const meta = preview.meta({ title: 'Components/Content/Product card', component: ProductCard, tags: ['autodocs'] });

export const Default = meta.story({ args: { title: 'First steps', subtitle: 'Four short lessons', kind: 'Program', href: '/programs/first-steps', headingLevel: 2 } });
export const WithBadge = meta.story({ args: { title: 'First steps', headingLevel: 2, children: <PublishStatusBadge status="draft" /> } });
