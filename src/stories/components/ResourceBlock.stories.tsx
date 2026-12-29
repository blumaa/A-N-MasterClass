import preview from '#storybook/preview';
import type { Resource } from '@/lib/data/types';
import { fromPlainText } from '@/lib/doc/doc';
import { ResourceBlock } from '@/components/ResourceBlock/ResourceBlock';

const base: Resource = {
  id: 'resource-1',
  spaceId: 'space-1',
  kind: 'link',
  title: 'Practice sheet',
  text: null,
  url: 'https://example.com/practice',
  vimeoId: null,
  aspect: null,
  filePath: null,
  fileSize: null,
  altText: null,
  tags: [],
  inLibrary: false,
  createdAt: new Date('2030-01-01T00:00:00Z'),
};

const meta = preview.meta({ title: 'Components/Content/Library item', component: ResourceBlock, tags: ['autodocs'] });

export const Link = meta.story({ args: { resource: base, title: 'Practice sheet', href: '#' } });
export const Text = meta.story({ args: { resource: { ...base, kind: 'text', url: null, text: fromPlainText('Breathe before you start.') }, title: 'Before you start', href: '#' } });
export const Document = meta.story({ args: { resource: { ...base, kind: 'document', url: null, filePath: 'space/sheet.pdf', fileSize: 248_000 }, title: 'Practice sheet', href: '#' } });
