import preview from '#storybook/preview';
import { screen, screenMeta } from '../screen/screenStory';
import { HUB, MEMBER, NEWCOMER } from './addresses';

const meta = preview.meta({ title: 'Journeys/3 Home', ...screenMeta });

export const Home = meta.story(screen(`${HUB}/home`, MEMBER));
export const HomeNothingYet = meta.story(screen(`${HUB}/home`, NEWCOMER));
export const Calendar = meta.story(screen(`${HUB}/home/calendar`, MEMBER));
