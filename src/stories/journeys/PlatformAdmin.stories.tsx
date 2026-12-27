import preview from '#storybook/preview';
import { screen, screenMeta } from '../screen/screenStory';
import { PLATFORM, PLATFORM_OWNER } from './addresses';

const meta = preview.meta({ title: 'Journeys/7 Platform admin', ...screenMeta });

export const AllSpaces = meta.story(screen(`${PLATFORM}/admin/spaces`, PLATFORM_OWNER));
export const OneSpace = meta.story(screen(`${PLATFORM}/admin/spaces/alexander`, PLATFORM_OWNER));
export const NewSpace = meta.story(screen(`${PLATFORM}/admin/new-space`, PLATFORM_OWNER));
export const People = meta.story(screen(`${PLATFORM}/admin/people`, PLATFORM_OWNER));
