// Where the sample screens live, and who looks at them. A moved page = one change here or in its story.
import { SEED_IDS } from '@/lib/data/fake/seed';
import { FIDDLE_IDS } from '@/lib/data/fake/seedFiddle';
import { SAMPLE_IDS } from '@/lib/data/fake/seedSample';

export const HUB = 'http://discover.localhost';
export const SPACE = 'http://alexander.localhost';
/** Its organization has closed. */
export const CLOSED = 'http://banjo-circle.localhost';
/** Its only live space: members land here. */
export const CLOSED_SPACE = 'http://banjo.localhost';
export const PLATFORM = 'http://localhost';

export const MEMBER = SEED_IDS.student;
export const NEWCOMER = SAMPLE_IDS.newcomer;
/** Has a login, is in another organization only. */
export const OUTSIDER = FIDDLE_IDS.owner;
export const ADMIN = SEED_IDS.alexanderOwner;
export const PLATFORM_OWNER = SEED_IDS.platformAdmin;
