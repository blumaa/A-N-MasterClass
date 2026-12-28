import preview from '#storybook/preview';
import { ClosingSection } from '@/features/platform/components/ClosingSection';

const meta = preview.meta({ title: 'Components/Platform/Closing section', component: ClosingSection, tags: ['autodocs'] });

const args = { slug: 'rope-evenings', closing: null, mailbox: true, action: async () => null };
const dates = { closedAt: new Date('2026-12-01T12:00:00Z'), accessUntil: new Date('2027-03-01T12:00:00Z') };

export const Open = meta.story({ args });
export const Closed = meta.story({ args: { ...args, closing: { ...dates, ended: false, left: { running: 1, untold: 2 } } } });
export const Ended = meta.story({ args: { ...args, closing: { ...dates, ended: true, left: { running: 0, untold: 0 } } } });
