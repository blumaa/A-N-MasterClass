// Studio > Program > Outline: lessons and their steps.
import { EmptyState, Heading, Stack, Text } from '@/components/ui/mds';
import type { Curriculum } from '../api/curriculum';
import { AddNamed } from './AddNamed';
import { LessonCard } from './LessonCard';
import styles from './Curriculum.module.css';

const hasDrafts = ({ lessons }: Curriculum): boolean =>
  lessons.some((l) => l.lesson.status === 'draft' || l.steps.some((s) => s.step.status === 'draft'));

export function CurriculumEditor({ curriculum }: { curriculum: Curriculum }) {
  const { program, lessons, freeLessons, librarySteps, lessonUses } = curriculum;
  const add = (
    <AddNamed
      what="lesson"
      variant="primary"
      create={{ op: 'createLesson', programId: program.id }}
      pick={{
        fields: { op: 'addLesson', programId: program.id },
        idName: 'lessonId',
        items: freeLessons.map((l) => ({ id: l.id, title: l.title })),
      }}
    />
  );
  if (lessons.length === 0)
    return <EmptyState level={2} title="No lessons yet" description="A program is made of lessons. Each lesson holds steps." action={add} />;
  return (
    <Stack gap="base">
      <div className={styles.head}>
        <Heading level={2} variant="title">
          Lessons
        </Heading>
        <span className={styles.tools}>{add}</span>
      </div>
      {hasDrafts(curriculum) ? <Text tone="muted">Students do not see drafts. Open the menu of a lesson or step to publish it.</Text> : null}
      {lessons.map((placed, i) => (
        <LessonCard
          key={placed.id}
          programSlug={program.slug}
          placed={placed}
          earlier={lessons.slice(0, i)}
          librarySteps={librarySteps}
          uses={lessonUses[placed.lesson.id] ?? 0}
          first={i === 0}
          last={i === lessons.length - 1}
        />
      ))}
    </Stack>
  );
}
