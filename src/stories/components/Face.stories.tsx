import preview from '#storybook/preview';
import { Face } from '@/components/Face/Face';
import { ROBIN } from './sample';

const meta = preview.meta({ title: 'Components/Page parts/Face', component: Face, tags: ['autodocs'] });

export const Medium = meta.story({ args: { person: ROBIN } });
export const Small = meta.story({ args: { person: ROBIN, size: 'sm' } });
