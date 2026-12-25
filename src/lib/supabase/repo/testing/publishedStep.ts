// Contract fixture: one published lesson with one published step, placed in a program. Returns the step id.
import type { ContentRepo } from '@/lib/data/contentRepo';

export async function publishedStep(content: ContentRepo, spaceId: string, programId: string): Promise<string> {
  const lesson = await content.createLesson({ spaceId, title: 'L' });
  await content.updateLesson(lesson.id, { status: 'published' });
  await content.addLesson(programId, lesson.id);
  const step = await content.createStep({ spaceId, title: 'S' });
  await content.updateStep(step.id, { status: 'published' });
  await content.addStep(lesson.id, step.id);
  return step.id;
}
