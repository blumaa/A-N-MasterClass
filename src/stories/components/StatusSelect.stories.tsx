import preview from '#storybook/preview';
import { StatusSelect } from '@/components/StatusSelect/StatusSelect';

const meta = preview.meta({ title: 'Components/Forms/Status select', component: StatusSelect, tags: ['autodocs'] });

export const Draft = meta.story({ args: { value: 'draft' } });
export const Published = meta.story({ args: { value: 'published' } });
