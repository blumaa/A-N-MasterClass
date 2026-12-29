import preview from '#storybook/preview';
import { SAMPLE_IDS } from '@/lib/data/fake/seedSample';
import { screen, screenMeta } from '../screen/screenStory';
import { ADMIN, HUB, SPACE } from './addresses';

const meta = preview.meta({ title: 'Journeys/8 Studio', ...screenMeta });

export const Programs = meta.story(screen(`${SPACE}/studio`, ADMIN));
export const OneProgram = meta.story(screen(`${SPACE}/studio/programs/shibari-101`, ADMIN));
export const ContentLibrary = meta.story(screen(`${SPACE}/studio/library`, ADMIN));
export const OneFile = meta.story(screen(`${SPACE}/studio/library/resources/${SAMPLE_IDS.audio}`, ADMIN));
export const EditStep = meta.story(screen(`${SPACE}/studio/library/steps/step-intro`, ADMIN));
export const Coaching = meta.story(screen(`${SPACE}/studio/coaching`, ADMIN));
export const Clubs = meta.story(screen(`${SPACE}/studio/clubs`, ADMIN));
export const OneClub = meta.story(screen(`${SPACE}/studio/clubs/${SAMPLE_IDS.club}`, ADMIN));
export const ClubEmail = meta.story(screen(`${SPACE}/studio/clubs/${SAMPLE_IDS.club}/email`, ADMIN));
export const CommunityGroups = meta.story(screen(`${SPACE}/studio/communities`, ADMIN));
export const SpacePage = meta.story(screen(`${SPACE}/studio/site`, ADMIN));
export const Look = meta.story(screen(`${SPACE}/studio/branding`, ADMIN));
export const FrontPage = meta.story(screen(`${SPACE}/studio/front-page`, ADMIN));
export const People = meta.story(screen(`${SPACE}/studio/people`, ADMIN));
export const Team = meta.story(screen(`${SPACE}/studio/team`, ADMIN));
export const Sales = meta.story(screen(`${SPACE}/studio/offers`, ADMIN));
export const Payments = meta.story(screen(`${SPACE}/studio/payments`, ADMIN));
export const SharedStudio = meta.story(screen(`${HUB}/studio/communities`, ADMIN));
export const Spaces = meta.story(screen(`${HUB}/studio/spaces`, ADMIN));
export const Email = meta.story(screen(`${HUB}/studio/email`, ADMIN));
export const History = meta.story(screen(`${HUB}/studio/history`, ADMIN));
