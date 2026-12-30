import preview from '#storybook/preview';
import { NewContent } from '@/features/studio/components/NewContent';

const meta = preview.meta({ title: 'Components/Studio/New content', component: NewContent, tags: ['autodocs'] });

export const Files = meta.story({ args: { section: 'resources' } });
export const Steps = meta.story({ args: { section: 'steps' } });
export const Lessons = meta.story({ args: { section: 'lessons' } });
