import preview from '#storybook/preview';
import { MonthCalendar } from '@/components/MonthCalendar/MonthCalendar';
import { monthGrid } from '@/lib/calendar/month';

const meta = preview.meta({ title: 'Components/Page parts/Month calendar', component: MonthCalendar, tags: ['autodocs'] });

export const Default = meta.story({ args: { 
    month: monthGrid('2030-01'),
    items: [
      { key: '1', date: '2030-01-17', time: '19:00', title: 'Book club', href: '/clubs/book-club' },
      { key: '2', date: '2030-01-24', time: '19:00', title: 'Book club', href: '/clubs/book-club' },
    ],
    today: '2030-01-15',
    prevHref: '?month=2029-12',
    nextHref: '?month=2030-02',
   } });
