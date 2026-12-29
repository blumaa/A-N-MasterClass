import preview from '#storybook/preview';
import { Trail } from '@/components/Trail/Trail';

const meta = preview.meta({ title: 'Components/Page parts/You are here', component: Trail, tags: ['autodocs'] });

export const InsideAnArea = meta.story({ args: { site: 'Alexander', area: 'Programs', areaHref: '/#offers' } });
export const OnThePageOfTheArea = meta.story({ args: { site: 'Alexander', area: 'Blog', areaHref: null } });
