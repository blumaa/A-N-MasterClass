import preview from '#storybook/preview';
import { SAMPLE_IDS } from '@/lib/data/fake/seedSample';
import { screen, screenMeta } from '../screen/screenStory';
import { HUB, MEMBER } from './addresses';

const meta = preview.meta({ title: 'Journeys/5 Community', ...screenMeta });

export const Community = meta.story(screen(`${HUB}/community/discover-kinbaku`, MEMBER));
export const CommunityVisitor = meta.story(screen(`${HUB}/community/discover-kinbaku`));
export const Post = meta.story(screen(`${HUB}/community/discover-kinbaku/posts/${SAMPLE_IDS.post}`, MEMBER));
export const PostVisitor = meta.story(screen(`${HUB}/community/discover-kinbaku/posts/${SAMPLE_IDS.post}`));
export const PrivateGroup = meta.story(screen(`${HUB}/community/discover-kinbaku/channels/${SAMPLE_IDS.clubChannel}`, MEMBER));
