import preview from '#storybook/preview';
import { useState } from 'react';
import { MentionTextarea } from '@/components/mentions/MentionTextarea';
import { MEMBERS } from './sample';

const meta = preview.meta({ title: 'Components/Forms/Text box with mentions', component: MentionTextarea, tags: ['autodocs'] });

/** Type @ to mention someone. */
export const Default = meta.story({
  args: { value: 'Thanks @[Robin](robin)!', onChange: () => {}, members: MEMBERS, 'aria-label': 'Message' },
  render: function Typed(args) {
    const [value, setValue] = useState(args.value);
    return <MentionTextarea {...args} value={value} onChange={setValue} />;
  },
});
