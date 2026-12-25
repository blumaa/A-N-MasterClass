// Content blocks of an open step (G6, G35): library resources and quizzes. Video = Vimeo by ref (G9).
// Document = plain anchor (full navigation) to the route that checks step access and redirects to a
// short-lived signed URL. Picture and audio load from that same route.
// Quiz = questions without the key (G26).
import { Heading, Link, Stack, Text } from '@/components/ui/mds';
import { DocBody } from '@/components/DocBody/DocBody';
import { VimeoEmbed } from '@/components/VimeoEmbed/VimeoEmbed';
import type { Part, Resource, ResourceKind } from '@/lib/data/types';
import { fileType, formatBytes } from '@/lib/format/bytes';
import { vimeoPlayerUrl } from '@/lib/video/vimeo';
import type { QuizView } from '../api/quizView';
import { partFileHref } from '../paths';
import { QuizBlock } from './QuizBlock';
import styles from './StepParts.module.css';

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

/** One library resource inside a step. `href` = its file route (access checked there). */
function ResourceBlock({ resource, title, href }: { resource: Resource; title: string | null; href: string }) {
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

/** These print their own label, so no heading above. */
const LABELLED: ReadonlySet<ResourceKind> = new Set(['document', 'link']);

type Quizzes = Record<string, QuizView>;

function PartBlock({ part, programSlug, quizzes }: { part: Part; programSlug: string; quizzes: Quizzes }) {
  if (part.resource) {
    return <ResourceBlock resource={part.resource} title={part.title} href={partFileHref(programSlug, part.stepId, part.id)} />;
  }
  const quiz = quizzes[part.id];
  return quiz ? (
    <QuizBlock quiz={quiz} passPercent={part.passPercent} programSlug={programSlug} stepId={part.stepId} partId={part.id} />
  ) : null;
}

type Props = { parts: Part[]; programSlug: string; quizzes?: Quizzes };

export function StepParts({ parts, programSlug, quizzes = {} }: Props) {
  return (
    <Stack gap="loose">
      {parts.map((part) => (
        <Stack as="section" gap="tight" key={part.id} aria-label={part.title ?? undefined}>
          {part.title && !(part.resource && LABELLED.has(part.resource.kind)) ? (
            <Heading level={3} variant="subtitle">
              {part.title}
            </Heading>
          ) : null}
          <PartBlock part={part} programSlug={programSlug} quizzes={quizzes} />
        </Stack>
      ))}
    </Stack>
  );
}
