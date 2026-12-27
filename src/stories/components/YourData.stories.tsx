import preview from '#storybook/preview';
import { YourData } from '@/features/account/components/YourData';

const action = async () => null;
const meta = preview.meta({
  title: 'Components/Settings/YourData',
  component: YourData,
  tags: ['autodocs'],
  args: { exportHref: '#', spaceName: 'Alexander', organizationName: 'Discover', leaveAction: action, deleteAction: action, canLeave: true },
});

export const Member = meta.story();
export const Admin = meta.story({ args: { canLeave: false } });
