// One line that says when a lesson opens in a program (G7, G8, G26). Null: open from the start.
import type { ProgramLesson } from '@/lib/data/types';
import { formatDate } from '@/lib/format/date';

type Rules = Pick<ProgramLesson, 'unlockAfterStepId' | 'unlockQuizPartId' | 'releaseAfterDays' | 'releaseAt'>;
type Names = { steps: ReadonlyMap<string, string>; quizzes: ReadonlyMap<string, string> };

const quoted = (name: string | undefined): string | null => (name ? `"${name}"` : null);

export function openingNote(rules: Rules, { steps, quizzes }: Names): string | null {
  const { unlockAfterStepId: step, unlockQuizPartId: quiz, releaseAfterDays: days, releaseAt } = rules;
  const parts = [
    step && `after ${quoted(steps.get(step)) ?? 'another step'} is complete`,
    quiz && `after ${quizzes.has(quiz) ? `the quiz ${quoted(quizzes.get(quiz))}` : 'another quiz'} is passed`,
    days && `${days} ${days === 1 ? 'day' : 'days'} after joining`,
    releaseAt && `on ${formatDate(releaseAt)}`,
  ].filter(Boolean);
  return parts.length ? `Opens ${parts.join(', ')}` : null;
}
