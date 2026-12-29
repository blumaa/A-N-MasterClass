// One library resource as members see it: in a step and in the member library. Video = Vimeo by ref (G9).
// Document = plain anchor (full navigation) to a route that checks access and redirects to a
// short-lived signed URL. Picture and audio load from that same route.
import { DocBody } from '@/components/DocBody/DocBody';
import { Link, Text } from '@/components/ui/mds';
import { VimeoEmbed } from '@/components/VimeoEmbed/VimeoEmbed';
import type { Resource, ResourceKind } from '@/lib/data/types';
import { fileType, formatBytes } from '@/lib/format/bytes';
import { vimeoPlayerUrl } from '@/lib/video/vimeo';
import styles from './ResourceBlock.module.css';

/** These print their own label, so no heading above. */
export const LABELLED: ReadonlySet<ResourceKind> = new Set(['document', 'link']);

function DocumentBlock({ label, resource, filePath, href }: { label: string; resource: Resource; filePath: string; href: string }) {
  const facts = [fileType(filePath), resource.fileSize ? formatBytes(resource.fileSize) : null].filter(Boolean).join(' · ');
  return (
    <div className={styles.download}>
      <Link variant="standalone" href={href}>
        {label}
      </Link>
      <Text tone="muted" variant="note">
        {facts}
      </Text>
    </div>
  );
}

type Props = {
  resource: Resource;
  /** Shown instead of the library name. */
  title: string | null;
  /** Its file route (access checked there). */
  href: string;
};

export function ResourceBlock({ resource, title, href }: Props) {
  const label = title ?? resource.title;
  switch (resource.kind) {
    case 'video':
      return resource.vimeoId ? (
        <VimeoEmbed src={vimeoPlayerUrl(resource.vimeoId)} title={label} aspect={resource.aspect ?? 16 / 9} />
      ) : null;
    case 'document':
      return resource.filePath ? <DocumentBlock label={label} resource={resource} filePath={resource.filePath} href={href} /> : null;
    case 'audio':
      return resource.filePath ? <audio className={styles.audio} controls preload="none" src={href} aria-label={label} /> : null;
    case 'picture':
      return resource.filePath ? (
        <figure className={styles.image}>
          {/* Signed redirect to private storage: no next/image optimiser in between. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={href} alt={resource.altText ?? ''} loading="lazy" className={styles.picture} />
        </figure>
      ) : null;
    case 'link':
      return resource.url ? (
        <Link variant="standalone" href={resource.url} target="_blank" rel="noopener noreferrer">
          {label}
        </Link>
      ) : null;
    case 'text':
      return resource.text ? <DocBody doc={resource.text} /> : null;
  }
}
