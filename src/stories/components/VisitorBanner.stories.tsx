import preview from '#storybook/preview';
import { VisitorBanner } from '@/features/community/components/VisitorBanner';

const meta = preview.meta({ title: 'Components/Community/Visitor banner', component: VisitorBanner, tags: ['autodocs'] });

export const Default = meta.story({ args: { path: '/community/sample' } });
