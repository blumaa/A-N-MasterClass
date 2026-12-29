import preview from '#storybook/preview';
import { Composer } from '@/features/community/components/Composer';
import { MEMBERS, saved } from './sample';

const meta = preview.meta({ title: 'Components/Community/Message box', component: Composer, tags: ['autodocs'] });

export const Default = meta.story({ args: { action: saved, fields: {}, members: MEMBERS, submit: 'Post', label: 'New post', placeholder: 'Say hello…' } });
