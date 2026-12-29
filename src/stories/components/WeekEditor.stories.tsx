import preview from '#storybook/preview';
import { WeekEditor } from '@/features/coaching/components/WeekEditor';

const meta = preview.meta({ title: 'Components/Coaching/Weekly hours', component: WeekEditor, tags: ['autodocs'] });

export const Default = meta.story({ args: { rules: [], defaultHours: true, timeZone: 'Europe/Berlin' } });
