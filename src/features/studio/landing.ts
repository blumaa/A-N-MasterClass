// Where an editor lands after a command; null = stays on the page.
import type { ContentCommand } from './api/edit';
import { studioContentHref, studioProgramHref } from './paths';

/** New program or loose library item: its own page. An uploaded file is complete, so its editor stays. Else `asked` (a Studio path from the form). */
export function landingOf(c: ContentCommand, id: string | undefined, asked: unknown): string | null {
  if (c.op === 'createProgram') return studioProgramHref(c.slug);
  if (id) {
    if (c.op === 'copyContent') return studioContentHref(c.type, id);
    if (c.op === 'createResource' && !c.stepId && !c.content?.filePath) return studioContentHref('resources', id);
    if (c.op === 'createStep' && !c.lessonId) return studioContentHref('steps', id);
    if (c.op === 'createLesson' && !c.programId) return studioContentHref('lessons', id);
  }
  return typeof asked === 'string' && asked.startsWith('/studio') ? asked : null;
}
