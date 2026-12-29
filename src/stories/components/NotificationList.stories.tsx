import preview from '#storybook/preview';
import { NotificationList } from '@/features/community/components/NotificationList';
import { daysAgo } from './sample';

const meta = preview.meta({ title: 'Components/Community/Notifications', component: NotificationList, tags: ['autodocs'] });

export const Default = meta.story({ args: { 
    items: [
      { id: 'n1', text: 'Kim replied to your post', createdAt: daysAgo(0), unread: true, href: '/community' },
      { id: 'n2', text: 'Robin mentioned you', createdAt: daysAgo(2), unread: false, href: '/community' },
    ],
   } });
export const Empty = meta.story({ args: { items: [] } });
