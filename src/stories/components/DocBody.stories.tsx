import preview from '#storybook/preview';
import { fromPlainText } from '@/lib/doc/doc';
import { DocBody } from '@/components/DocBody/DocBody';

const TEXT = fromPlainText('Breathe before you start.\n\nTake your time with the first knot.');

const meta = preview.meta({ title: 'Components/Content/Text', component: DocBody, tags: ['autodocs'] });

export const Default = meta.story({ args: { doc: TEXT } });
