import preview from '#storybook/preview';
import { screen, screenMeta } from '../screen/screenStory';
import { HUB, MEMBER, SPACE } from './addresses';

const meta = preview.meta({ title: 'Journeys/1 Find', ...screenMeta });

export const Discover = meta.story(screen(`${HUB}/`));
export const DiscoverSignedIn = meta.story(screen(`${HUB}/`, MEMBER));
export const SpacePage = meta.story(screen(`${SPACE}/`));
export const SpacePageSignedIn = meta.story(screen(`${SPACE}/`, MEMBER));
