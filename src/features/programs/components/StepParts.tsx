// Content blocks of an open step (G6, G35): library resources and quizzes (questions without the key, G26).
import { LABELLED, ResourceBlock } from '@/components/ResourceBlock/ResourceBlock';
import { Heading, Stack } from '@/components/ui/mds';
import type { Part } from '@/lib/data/types';
import type { QuizView } from '../api/quizView';
import { partFileHref } from '../paths';
import { QuizBlock } from './QuizBlock';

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
