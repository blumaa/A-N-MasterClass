import preview from '#storybook/preview';
import { ChannelNav } from '@/features/community/components/ChannelNav';
import type { Channel } from '@/lib/data/types';

const channel = (id: string, title: string): Channel => ({ id, title, communityId: 'sample', accessGroupId: 'everyone', kind: 'feed', privacy: 'public', readOnly: false, position: 0 });

const meta = preview.meta({ title: 'Components/Community/Groups menu', component: ChannelNav, tags: ['autodocs'] });

export const Default = meta.story({ args: { 
    community: 'sample',
    title: 'Sample community',
    activeId: 'general',
    sections: [
      { id: 'public', label: 'Public', channels: [channel('general', 'General'), channel('events', 'Events')] },
      { id: 'space', label: 'Sample space', channels: [channel('class', 'Class talk')] },
    ],
   } });
