// The client's copy: library items and lessons as pages.
import type { LessonStep, Part, QuizQuestion, Resource } from '@/lib/data/types';
import type { Repo } from '@/lib/data/repo';
import { docHtml } from '@/lib/doc/docHtml';
import { inBatches } from './inBatches';
import { linkHtml, quiet, tag } from './page';
import type { Shelf } from './shelf';

export type CopyLesson = { id: string; title: string; description: string | null; status: string };

export function resourceHtml(resource: Resource, shelf: Shelf, folder: string): string {
  const { kind, title, text, url, vimeoId, filePath, altText } = resource;
  if (kind === 'text') return text ? docHtml(text) : '';
  if (kind === 'video') return vimeoId ? `<p>${linkHtml(`https://vimeo.com/${vimeoId}`, `Video on Vimeo: ${title}`)}</p>` : '';
  if (kind === 'link') return url ? `<p>${linkHtml(url, title)}</p>` : '';
  if (!filePath) return '';
  const href = shelf.put(folder, 'resources', filePath, title);
  return `<p>${linkHtml(href, `${title} (${kind})`)}</p>${altText ? quiet(altText) : ''}`;
}

function quizHtml(questions: readonly QuizQuestion[], key: ReadonlySet<string>): string {
  return questions
    .map((q) => `${tag('p', q.prompt)}<ul>${q.options.map((o) => tag('li', key.has(o.id) ? `${o.label} (right answer)` : o.label)).join('')}</ul>`)
    .join('');
}

/** Lessons in the order given, with their steps, parts and quizzes. */
export async function lessonsHtml(repo: Repo, lessons: readonly CopyLesson[], shelf: Shelf, folder: string): Promise<string> {
  const steps = await repo.lessonSteps(lessons.map((l) => l.id));
  const partsOf = new Map(await inBatches([...new Set(steps.map((s) => s.step.id))], async (id) => [id, await repo.parts(id)] as const));
  const quizIds = [...partsOf.values()].flat().filter((p) => p.resource === null).map((p) => p.id);
  const [questions, key] = await Promise.all([repo.quizQuestions(quizIds), repo.quizKey(quizIds)]);

  const partHtml = (part: Part) =>
    tag('h4', part.title) + (part.resource ? resourceHtml(part.resource, shelf, folder) : quizHtml(questions.filter((q) => q.partId === part.id), key));
  const stepHtml = ({ step }: LessonStep) => tag('h3', step.title) + tag('p', step.description) + (partsOf.get(step.id) ?? []).map(partHtml).join('');
  return lessons
    .map(
      (lesson) =>
        `<article>${tag('h2', lesson.title)}${lesson.status === 'draft' ? quiet('Draft') : ''}${tag('p', lesson.description)}${steps
          .filter((s) => s.lessonId === lesson.id)
          .map(stepHtml)
          .join('')}</article>`,
    )
    .join('');
}
