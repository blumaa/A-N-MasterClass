// Studio > Content library > Lesson: details, steps, where it is used.
import { Heading, Stack } from '@/components/ui/mds';
import type { LibraryLesson } from '../api/library';
import { studioContentHref } from '../paths';
import { ContentActions } from './ContentActions';
import { DetailsForm } from './DetailsForm';
import { LessonSteps } from './LessonSteps';
import { SharedNote } from './SharedNote';

export function LessonEditor({ data }: { data: LibraryLesson }) {
  const { lesson, steps, librarySteps, places } = data;
  return (
    <Stack gap="loose">
      <SharedNote uses={places.length} holder="program" />
      <DetailsForm item={lesson} fields={{ op: 'updateLesson', lessonId: lesson.id }} submit="Save lesson" />
      <Heading level={2} variant="title">
        Steps
      </Heading>
      <LessonSteps lessonId={lesson.id} steps={steps} librarySteps={librarySteps} stepHref={(id) => studioContentHref('steps', id)} />
      <ContentActions type="lessons" id={lesson.id} title={lesson.title} places={places} />
    </Stack>
  );
}
