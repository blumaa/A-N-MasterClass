// Step page (G6/G7): outline beside, parts, Complete & Continue, step comments, prev/next.
import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SectionLayout } from '@/components/SectionLayout/SectionLayout';
import { ButtonLink } from '@/components/ui/links';
import { EmptyState, Heading, Stack, Text } from '@/components/ui/mds';
import { Faces } from '@/components/Face/Face';
import { facePhotos } from '@/app/[space]/facePhotos';
import { communityAction } from '@/app/[space]/communityActions';
import { stepThread } from '@/features/community/api/notifications';
import { CommentThread } from '@/features/community/components/CommentThread';
import { accessLabel } from '@/features/programs/accessLabel';
import { stepOpen, stepView } from '@/features/programs/api/step';
import { CompleteButton } from '@/features/programs/components/CompleteButton';
import { ProgramOutline } from '@/features/programs/components/ProgramOutline';
import { StepParts } from '@/features/programs/components/StepParts';
import { stepHref } from '@/features/programs/paths';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';
import styles from './page.module.css';

type Props = PageProps<'/[space]/programs/[program]/[step]'>;

async function load(params: Props['params']) {
  const { space, program, step } = await params;
  return loadBy(space, program, step);
}

// cache: generateMetadata and the page both load it (one set of queries per request).
const loadBy = cache(async (space: string, program: string, step: string) => {
  const viewer = await currentViewer(space);
  if (!viewer) return null;
  const now = new Date();
  const repo = getRepo();
  const view = await stepView(repo, viewer, program, step, now);
  if (!view) return null;
  const thread = await stepThread(repo, viewer, view.step.id, (id) => stepOpen(repo, viewer, id, now));
  const faces = thread && thread.comments.length > 0 ? await facePhotos(viewer, viewer.space.id) : {};
  return { view, now, thread, faces, signedIn: viewer.profile !== null };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await load(params);
  return data ? { title: data.view.step.title } : {};
}

export default async function StepPage({ params }: Props) {
  const data = await load(params);
  if (!data) notFound();
  const { view, now, thread, faces, signedIn } = data;
  const { outline, step, access, parts, quizzes, prevStepId, nextStepId } = view;
  const slug = outline.program.slug;
  const blocked = accessLabel(access, now);
  return (
    <SectionLayout
      label={outline.program.title}
      wide
      nav={<ProgramOutline outline={outline} currentStepId={step.id} now={now} />}
    >
      <article>
        <Stack gap="loose">
          <Heading level={1} variant="title">
            {step.title}
          </Heading>
          {step.description ? <Text tone="secondary">{step.description}</Text> : null}
          {blocked ? (
            <EmptyState title="Locked" description={blocked} />
          ) : (
            <>
              <StepParts parts={parts} programSlug={slug} quizzes={quizzes} />
              {signedIn ? <CompleteButton programSlug={slug} stepId={step.id} done={step.done} /> : null}
              {thread ? (
                <Faces photos={faces}>
                  <CommentThread
                    action={communityAction}
                    target={{ type: 'step', id: step.id }}
                    comments={thread.comments}
                    members={[]}
                    canComment={thread.canComment}
                    moderate={thread.moderate}
                  />
                </Faces>
              ) : null}
            </>
          )}
          <nav aria-label="Step" className={styles.pager}>
            {prevStepId ? (
              <ButtonLink href={stepHref(slug, prevStepId)} variant="ghost">
                Previous
              </ButtonLink>
            ) : (
              <span />
            )}
            {nextStepId ? (
              <ButtonLink href={stepHref(slug, nextStepId)} variant="ghost">
                Next
              </ButtonLink>
            ) : null}
          </nav>
        </Stack>
      </article>
    </SectionLayout>
  );
}
