import preview from '#storybook/preview';
import { SubmitButton } from '@/components/SubmitButton/SubmitButton';

const meta = preview.meta({ title: 'Components/Forms/Submit button', component: SubmitButton, tags: ['autodocs'] });

export const Default = meta.story({ args: { children: 'Save' } });
