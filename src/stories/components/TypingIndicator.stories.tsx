import preview from '#storybook/preview';
import { TypingIndicator } from '@/components/Typing/TypingIndicator';

const meta = preview.meta({ title: 'Components/Page parts/Typing line', component: TypingIndicator, tags: ['autodocs'] });

export const Default = meta.story({ args: { line: 'Robin is typing…' } });
