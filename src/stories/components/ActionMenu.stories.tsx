import preview from '#storybook/preview';
import { ActionMenu } from '@/components/ActionMenu/ActionMenu';
import { saved } from './sample';

const meta = preview.meta({ title: 'Components/Actions/Action menu', component: ActionMenu, tags: ['autodocs'] });

const items = [
  { label: 'Details', dialog: 'A form shows here.' },
  { label: 'Move up', fields: { op: 'move' }, done: 'Moved' },
  { label: 'Remove', fields: { op: 'remove' }, confirm: { title: 'Remove this?', description: 'It stays in your library.' } },
];

export const Default = meta.story({ args: { label: 'More for Safety basics', items, action: saved } });
export const WithWords = meta.story({ args: { label: 'New content', text: 'New', items, action: saved } });
