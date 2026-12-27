import preview from '#storybook/preview';
import { SlotPicker } from '@/features/coaching/components/SlotPicker';
import { bookingCalendar } from '@/features/coaching/display';

const SLOTS = ['2030-01-17T09:00Z', '2030-01-17T10:00Z', '2030-01-22T14:00Z'].map((iso) => new Date(iso));

const meta = preview.meta({ title: 'Components/Coaching/Time picker', component: SlotPicker, tags: ['autodocs'] });

export const Default = meta.story({ args: { calendar: bookingCalendar(SLOTS, 'Europe/Berlin'), timeZone: 'Europe/Berlin', coachZone: 'Europe/Berlin', minutes: 60, fields: {}, submit: 'Book' } });
