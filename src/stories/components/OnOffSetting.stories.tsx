import preview from '#storybook/preview';
import { OnOffSetting } from '@/components/OnOffSetting/OnOffSetting';
import { AppLink } from '@/components/ui/links';

const meta = preview.meta({
  title: 'Components/Forms/On off setting',
  component: OnOffSetting,
  tags: ['autodocs'],
  args: { title: 'Show blog', op: 'showBlog', action: async () => null },
});

export const On = meta.story({
  args: { on: true, description: 'Visitors can read your published posts.', link: <AppLink href="/blog">View blog</AppLink> },
});
export const Off = meta.story({ args: { on: false, description: 'Visitors cannot open your blog. Your posts are kept.' } });
