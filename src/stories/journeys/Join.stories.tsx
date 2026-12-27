import preview from '#storybook/preview';
import { screen, screenMeta } from '../screen/screenStory';
import { HUB, NEWCOMER, OUTSIDER } from './addresses';

const meta = preview.meta({ title: 'Journeys/2 Join', ...screenMeta });

export const JoinFree = meta.story(screen(`${HUB}/join`));
export const ChoosePassword = meta.story(screen(`${HUB}/settings/password?next=/home`, NEWCOMER));
export const Welcome = meta.story(screen(`${HUB}/welcome?next=/home`, OUTSIDER));
export const SignIn = meta.story(screen(`${HUB}/login`));
export const ForgotPassword = meta.story(screen(`${HUB}/forgot`));
