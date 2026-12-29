import preview from '#storybook/preview';
import { fromPlainText } from '@/lib/doc/doc';
import { RichTextField } from '@/components/RichTextField/RichTextField';

const TEXT = fromPlainText('Breathe before you start.\n\nTake your time with the first knot.');

const meta = preview.meta({ title: 'Components/Forms/Rich text field', component: RichTextField, tags: ['autodocs'] });

export const Empty = meta.story({ args: { name: 'text', label: 'Text', defaultValue: null } });
export const Filled = meta.story({ args: { name: 'text', label: 'Text', defaultValue: TEXT } });
