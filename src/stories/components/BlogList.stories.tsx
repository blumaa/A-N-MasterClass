import preview from '#storybook/preview';
import { BlogList } from '@/features/site/components/BlogList';

const meta = preview.meta({ title: 'Components/Content/Blog list', component: BlogList, tags: ['autodocs'] });

export const Empty = meta.story({ args: { posts: [] } });
