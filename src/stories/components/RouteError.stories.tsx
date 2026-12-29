import preview from '#storybook/preview';
import { RouteError } from '@/components/RouteStatus/RouteStatus';

const meta = preview.meta({ title: 'Components/Page parts/Page error', component: RouteError, tags: ['autodocs'] });

export const Default = meta.story({ args: { retry: () => {} } });
