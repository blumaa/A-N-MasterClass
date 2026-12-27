import preview from '#storybook/preview';
import { ReactionBar } from '@/features/community/components/ReactionBar';
import { saved } from './sample';

const meta = preview.meta({ title: 'Components/Community/Reactions', component: ReactionBar, tags: ['autodocs'] });

export const Member = meta.story({ args: { action: saved, targetType: 'post', targetId: 'post-1', reactions: [{ emoji: '❤️', count: 2, mine: true }], enabled: true } });
export const Visitor = meta.story({ args: { action: saved, targetType: 'post', targetId: 'post-1', reactions: [{ emoji: '❤️', count: 2, mine: false }], enabled: false } });
