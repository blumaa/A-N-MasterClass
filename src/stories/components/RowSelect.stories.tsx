import preview from '#storybook/preview';
import { RowSelect } from '@/components/fields/fields';

const meta = preview.meta({ title: 'Components/Forms/Row select', component: RowSelect, tags: ['autodocs'] });

export const Default = meta.story({ args: { name: 'program', label: 'Program', value: 'a', options: [{ id: 'a', title: 'First steps' }, { id: 'b', title: 'Floor work' }] } });
