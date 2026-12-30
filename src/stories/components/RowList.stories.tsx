import preview from '#storybook/preview';
import { RowList } from '@/components/RowList/RowList';
import { Field, Input } from '@/components/ui/mds';

const question = (item: unknown, row: number) => (
  <Field label="Question">
    <Input name={`q-${row}`} defaultValue={typeof item === 'string' ? item : ''} />
  </Field>
);

const meta = preview.meta({ title: 'Components/Forms/Row list', component: RowList, tags: ['autodocs'] });

export const Filled = meta.story({
  args: { title: 'Questions', itemLabel: 'Question', items: ['For beginners?', 'What do I need?'], children: question },
});
export const Empty = meta.story({ args: { title: 'Questions', itemLabel: 'Question', items: [], children: question } });
