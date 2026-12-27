import preview from '#storybook/preview';
import { HistoryList } from '@/features/platform/components/HistoryList';
import { change } from './sample';

const meta = preview.meta({ title: 'Components/Studio/History list', component: HistoryList, tags: ['autodocs'] });

export const Default = meta.story({
  args: {
    entries: [
      change({ id: 'c1', what: 'channels', label: 'General', changes: [{ field: 'title', from: 'Talk', to: 'General' }] }),
      change({ id: 'c2', action: 'removed', what: 'pages', label: 'Old news', actorName: null }),
      change({ id: 'c3', what: 'spaces', spaceId: 'space-1', label: 'Rope evenings', byPlatform: true, changes: [{ field: 'status', from: 'live', to: 'archived' }] }),
    ],
  },
});
export const Empty = meta.story({ args: { entries: [] } });
