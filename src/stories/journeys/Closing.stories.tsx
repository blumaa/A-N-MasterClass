import preview from '#storybook/preview';
import { screen, screenMeta } from '../screen/screenStory';
import { CLOSED, CLOSED_SPACE, NEWCOMER } from './addresses';

const meta = preview.meta({ title: 'Journeys/9 Closing', ...screenMeta });

export const Closed = meta.story(screen(`${CLOSED}/`));
export const ClosedSignedIn = meta.story(screen(`${CLOSED_SPACE}/`, NEWCOMER));
