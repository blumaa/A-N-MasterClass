import preview from '#storybook/preview';
import { NewContent } from '@/features/studio/components/NewContent';

const meta = preview.meta({ title: 'Components/Studio/New content', component: NewContent, tags: ['autodocs'] });

export const Default = meta.story({ args: {} });
