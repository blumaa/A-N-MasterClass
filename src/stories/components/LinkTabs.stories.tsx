import preview from '#storybook/preview';
import { LinkTabs } from '@/components/LinkTabs/LinkTabs';
import { NAV } from './sample';

const meta = preview.meta({ title: 'Components/Page parts/Link tabs', component: LinkTabs, tags: ['autodocs'] });

export const Default = meta.story({ args: { label: 'Sections', tabs: NAV, current: '/coaching' } });
