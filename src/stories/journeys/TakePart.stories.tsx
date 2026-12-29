import preview from '#storybook/preview';
import { SAMPLE_IDS } from '@/lib/data/fake/seedSample';
import { screen, screenMeta } from '../screen/screenStory';
import { MEMBER, SPACE } from './addresses';

const meta = preview.meta({ title: 'Journeys/4 Take part', ...screenMeta });

export const Program = meta.story(screen(`${SPACE}/programs/shibari-101`));
export const ProgramOwned = meta.story(screen(`${SPACE}/programs/shibari-101`, MEMBER));
export const Checkout = meta.story(screen(`${SPACE}/checkout/shibari-101`));
export const Step = meta.story(screen(`${SPACE}/programs/shibari-101/step-intro`, MEMBER));
export const Club = meta.story(screen(`${SPACE}/clubs/rope-book-club`, MEMBER));
export const ClubBeforeJoining = meta.story(screen(`${SPACE}/clubs/rope-book-club`));
export const ClubMeeting = meta.story(screen(`${SPACE}/clubs/rope-book-club/meetings/${SAMPLE_IDS.meetup}`, MEMBER));
export const Coaching = meta.story(screen(`${SPACE}/coaching/private-coaching`, MEMBER));
