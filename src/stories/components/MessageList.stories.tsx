import preview from '#storybook/preview';
import { MessageList } from '@/features/community/components/MessageList';
import { daysAgo, KIM, ROBIN, saved } from './sample';

const meta = preview.meta({ title: 'Components/Community/Messages', component: MessageList, tags: ['autodocs'] });

export const Default = meta.story({ args: { 
    action: saved,
    messages: [
      { id: 'm1', body: 'Is there a class on Thursday?', author: KIM, createdAt: daysAgo(1), canDelete: false, mine: false, attachment: null },
      { id: 'm2', body: 'Yes, at seven.', author: ROBIN, createdAt: daysAgo(1), canDelete: true, mine: true, attachment: null },
    ],
   } });
