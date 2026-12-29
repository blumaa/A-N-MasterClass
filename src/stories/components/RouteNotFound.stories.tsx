import preview from '#storybook/preview';
import { RouteNotFound } from '@/components/RouteStatus/RouteStatus';

const meta = preview.meta({ title: 'Components/Page parts/Not found', component: RouteNotFound, tags: ['autodocs'] });

export const Default = meta.story();
