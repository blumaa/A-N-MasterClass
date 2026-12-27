import preview from '#storybook/preview';
import { TimeZoneSelect } from '@/components/fields/fields';

const meta = preview.meta({ title: 'Components/Forms/Time zone select', component: TimeZoneSelect, tags: ['autodocs'] });

export const Default = meta.story({ args: { value: 'Europe/Berlin' } });
