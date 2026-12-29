import preview from '#storybook/preview';
import { PageHeader } from '@/components/PageHeader/PageHeader';
import { PublishStatusBadge } from '@/components/PublishStatusBadge/PublishStatusBadge';
import { ButtonLink } from '@/components/ui/links';

const meta = preview.meta({ title: 'Components/Page parts/Page header', component: PageHeader, tags: ['autodocs'] });

export const TitleOnly = meta.story({ args: { title: 'Programs' } });
export const Full = meta.story({
  args: {
    title: 'First steps',
    crumbs: [{ label: 'Programs', href: '/studio/programs' }, { label: 'First steps' }],
    description: 'Four short lessons for complete beginners',
    badges: <PublishStatusBadge status="draft" />,
    actions: <ButtonLink href="/programs/first-steps">View</ButtonLink>,
  },
});
