import preview from '#storybook/preview';
import { CopyLink } from '@/components/CopyLink/CopyLink';

const meta = preview.meta({ title: 'Components/Links/Copy link', component: CopyLink, tags: ['autodocs'] });

export const Default = meta.story({ args: { url: 'https://example.com/claim/sample' } });
