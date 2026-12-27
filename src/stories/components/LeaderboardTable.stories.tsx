import preview from '#storybook/preview';
import { LeaderboardTable } from '@/features/community/components/Leaderboard';
import { KIM, ROBIN } from './sample';

const meta = preview.meta({ title: 'Components/Community/Leaderboard', component: LeaderboardTable, tags: ['autodocs'] });

export const Default = meta.story({ args: { board: { period: 'week', rows: [{ rank: 1, author: ROBIN, points: 42 }, { rank: 2, author: KIM, points: 30 }], mine: { rank: 2, points: 30 } } } });
