// Studio > Program: outline (lessons and their steps), add a lesson, program settings.
import type { ImageSrc } from '@/components/ProductFields/ProductFields';
import { Field, Heading, Input, Stack } from '@/components/ui/mds';
import type { Curriculum } from '../api/curriculum';
import { CommandForm } from './CommandForm';
import { LessonCard } from './LessonCard';
import { LibraryPicker } from './LibraryPicker';
import { ProgramSettings } from './ProgramSettings';

type Props = { curriculum: Curriculum; imageSrc: ImageSrc };

export function CurriculumEditor({ curriculum, imageSrc }: Props) {
  const { program, lessons, freeLessons, librarySteps, lessonUses } = curriculum;
  return (
    <Stack gap="loose">
      <Heading level={2} variant="title">
        Lessons
      </Heading>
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
      <CommandForm inline fields={{ op: 'createLesson', programId: program.id }} submit="Add lesson" variant="primary" done="Added">
        <Field label="New lesson title">
          <Input name="title" required />
        </Field>
      </CommandForm>
      <LibraryPicker
        label="Pick a lesson from your library"
        fields={{ op: 'addLesson', programId: program.id }}
        idName="lessonId"
        items={freeLessons.map((l) => ({ id: l.id, title: l.title }))}
      />
      <Heading level={2} variant="title">
        Program settings
      </Heading>
      <ProgramSettings program={program} imageSrc={imageSrc} />
    </Stack>
  );
}
