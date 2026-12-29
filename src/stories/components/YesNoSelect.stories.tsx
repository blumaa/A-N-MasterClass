import preview from '#storybook/preview';
import { YesNoSelect } from '@/components/fields/fields';

const meta = preview.meta({ title: 'Components/Forms/Yes or no select', component: YesNoSelect, tags: ['autodocs'] });

export const Default = meta.story({ args: { name: 'certificates', label: 'Certificate', value: true, yes: 'Give one at the end', no: 'No certificate' } });
