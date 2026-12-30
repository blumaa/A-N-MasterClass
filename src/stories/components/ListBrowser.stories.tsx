import preview from '#storybook/preview';
import { ListBrowser, type ListSection } from '@/components/ListBrowser/ListBrowser';
import { Badge, Button } from '@/components/ui/mds';

const pages: ListSection = {
  value: 'pages',
  label: 'Pages',
  action: <Button>New page</Button>,
  rows: ['Home', 'About', 'Contact'].map((title, i) => ({
    href: `/pages/${i + 1}`,
    title,
    description: `/${title.toLowerCase()}`,
    trailing: i === 2 ? <Badge tone="warning">Draft</Badge> : undefined,
  })),
  empty: { title: 'No pages yet', description: 'Start with a home page.' },
};
const posts: ListSection = {
  value: 'posts',
  label: 'Blog posts',
  action: <Button>New post</Button>,
  rows: [{ href: '/posts/1', title: 'Our first evening' }],
  empty: { title: 'No posts yet', description: 'They show on your blog.' },
};

const meta = preview.meta({
  title: 'Components/Layout/List with search',
  component: ListBrowser,
  tags: ['autodocs'],
  args: { label: 'Search your pages', sections: [pages, posts] },
});
const at = (pathname: string) => ({ parameters: { nextjs: { appDirectory: true, navigation: { pathname } } } });

export const TwoSections = meta.story(at('/pages/2'));
export const OneSection = meta.story({ args: { sections: [pages] }, ...at('/pages') });
export const NothingYet = meta.story({ args: { sections: [{ ...pages, rows: [] }] }, ...at('/pages') });
