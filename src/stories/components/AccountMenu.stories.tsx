import preview from '#storybook/preview';
import { AccountMenu } from '@/components/AccountMenu/AccountMenu';
import { AppLink } from '@/components/ui/links';

const meta = preview.meta({ title: 'Components/Page parts/Account menu', component: AccountMenu, tags: ['autodocs'] });

export const Default = meta.story({
  args: { name: 'Robin', detail: 'robin@example.com', signOut: <button type="submit">Sign out</button>, children: <AppLink href="/settings">Settings</AppLink> },
});
