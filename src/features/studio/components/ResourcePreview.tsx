// A library resource as members get it: play, look, read or open it. Says what is missing when it is empty.
import { ResourceBlock } from '@/components/ResourceBlock/ResourceBlock';
import { Card, CardBody, Text } from '@/components/ui/mds';
import type { Resource, ResourceKind } from '@/lib/data/types';
import { studioResourceFileHref } from '../paths';

const MISSING: Record<ResourceKind, string> = {
  text: 'No text yet.',
  video: 'No video yet.',
  audio: 'No audio file yet.',
  picture: 'No picture yet.',
  document: 'No file yet.',
  link: 'No web address yet.',
};

/** Nothing for members to see yet. */
export const isEmptyResource = (r: Resource): boolean =>
  !{ text: r.text, video: r.vimeoId, link: r.url, audio: r.filePath, picture: r.filePath, document: r.filePath }[r.kind];

/** File name in the address: a replaced file gets a new address, so the browser never shows the old one. */
export const previewHref = (r: Resource): string =>
  `${studioResourceFileHref(r.id)}?v=${encodeURIComponent(r.filePath?.split('/').at(-1) ?? '')}`;

export function ResourcePreview({ resource, bare = false }: { resource: Resource; /** No frame: it sits in one already. */ bare?: boolean }) {
  const content = isEmptyResource(resource) ? (
    <Text tone="muted">{MISSING[resource.kind]}</Text>
  ) : (
    <ResourceBlock resource={resource} title={null} href={previewHref(resource)} />
  );
  if (bare) return content;
  return (
    <Card variant="sunken">
      <CardBody>{content}</CardBody>
    </Card>
  );
}
