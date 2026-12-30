import preview from '#storybook/preview';
import { DialogButton } from '@/components/Dialog/DialogButton';
import { SubHead } from '@/components/SubHead/SubHead';
import { Text } from '@/components/ui/mds';

const meta = preview.meta({ title: 'Components/Studio/Part title', component: SubHead, tags: ['autodocs'] });

export const Default = meta.story({ args: { title: 'Pages', description: 'What visitors see.' } });
export const WithButton = meta.story({
  args: { title: 'Pages', action: <DialogButton label="New page"><Text>The form shows here.</Text></DialogButton> },
});
