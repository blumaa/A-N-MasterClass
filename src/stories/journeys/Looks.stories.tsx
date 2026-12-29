// The two pages a look re-lays out, in all five. Other screens: pick a look in the toolbar.
import preview from '#storybook/preview';
import type { LookId } from '@/tokens/looks';
import { screen, screenMeta } from '../screen/screenStory';
import { HUB, MEMBER, SPACE } from './addresses';

const meta = preview.meta({ title: 'Journeys/Looks', ...screenMeta });

const program = (look: LookId) => ({ ...screen(`${SPACE}/programs/shibari-101`), globals: { look } });
const home = (look: LookId) => ({ ...screen(`${HUB}/home`, MEMBER), globals: { look } });

export const TilesProgram = meta.story(program('tiles'));
export const TilesHome = meta.story(home('tiles'));
export const CalmProgram = meta.story(program('calm'));
export const CalmHome = meta.story(home('calm'));
export const PersonalProgram = meta.story(program('personal'));
export const PersonalHome = meta.story(home('personal'));
export const StageProgram = meta.story(program('stage'));
export const StageHome = meta.story(home('stage'));
export const PosterProgram = meta.story(program('poster'));
export const PosterHome = meta.story(home('poster'));
