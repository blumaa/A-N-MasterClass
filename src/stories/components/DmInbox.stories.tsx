import preview from '#storybook/preview';
import { DmInbox } from '@/features/community/components/DmInbox';
import { daysAgo, KIM, TEACHER } from './sample';

const meta = preview.meta({ title: 'Components/Community/Inbox', component: DmInbox, tags: ['autodocs'] });

export const Default = meta.story({ args: { 
    items: [
      { id: 't1', site: 'Sample space', other: TEACHER, last: { body: 'See you Thursday', createdAt: daysAgo(0), mine: false }, unread: true },
      { id: 't2', site: 'Sample space', other: KIM, last: { body: 'Thank you!', createdAt: daysAgo(3), mine: true }, unread: false },
    ],
   } });
export const Empty = meta.story({ args: { items: [] } });
