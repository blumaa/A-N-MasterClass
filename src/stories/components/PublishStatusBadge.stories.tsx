import preview from '#storybook/preview';
import { PublishStatusBadge } from '@/components/PublishStatusBadge/PublishStatusBadge';

const meta = preview.meta({ title: 'Components/Page parts/Status badge', component: PublishStatusBadge, tags: ['autodocs'] });

export const Draft = meta.story({ args: { status: 'draft' } });
export const Published = meta.story({ args: { status: 'published' } });
