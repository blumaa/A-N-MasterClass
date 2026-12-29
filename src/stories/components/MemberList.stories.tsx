import preview from '#storybook/preview';
import { MemberList } from '@/features/community/components/MemberList';
import { KIM, ROBIN, TEACHER } from './sample';

const meta = preview.meta({ title: 'Components/Community/Members', component: MemberList, tags: ['autodocs'] });

export const Default = meta.story({ args: { members: [{ ...TEACHER, staff: true }, { ...ROBIN, staff: false }, { ...KIM, staff: false }] } });
