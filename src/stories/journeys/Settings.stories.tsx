import preview from '#storybook/preview';
import { SAMPLE_IDS } from '@/lib/data/fake/seedSample';
import { screen, screenMeta } from '../screen/screenStory';
import { HUB, MEMBER } from './addresses';

const meta = preview.meta({ title: 'Journeys/6 Messages and settings', ...screenMeta });

export const Messages = meta.story(screen(`${HUB}/messages`, MEMBER));
export const Conversation = meta.story(screen(`${HUB}/messages/${SAMPLE_IDS.thread}`, MEMBER));
export const Notifications = meta.story(screen(`${HUB}/notifications`, MEMBER));
export const NotificationSettings = meta.story(screen(`${HUB}/settings/notifications`, MEMBER));
export const Profile = meta.story(screen(`${HUB}/settings/profile`, MEMBER));
export const Account = meta.story(screen(`${HUB}/settings/account`, MEMBER));
export const Billing = meta.story(screen(`${HUB}/settings/billing`, MEMBER));
