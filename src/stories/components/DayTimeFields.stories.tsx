import preview from '#storybook/preview';
import { DayTimeFields } from '@/components/fields/DayTimeFields';

const meta = preview.meta({ title: 'Components/Forms/Day and time fields', component: DayTimeFields, tags: ['autodocs'] });

export const Default = meta.story({ args: { date: '2030-01-07', start: '19:00', end: '20:30' } });
