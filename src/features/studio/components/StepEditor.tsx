// Studio > Step: its content as members get it, add, where it is used. Same editor inside a program and in the library.
import { Stack, Text } from '@/components/ui/mds';
import type { LibraryStep } from '../api/library';
import { AddToStep } from './AddToStep';
import { ContentActions } from './ContentActions';
import { PartEditor } from './PartEditor';
import { SharedNote } from './SharedNote';

export function StepEditor({ data }: { data: LibraryStep }) {
  const { step, parts, places, quizzes, resources, resourceUses } = data;
  return (
    <Stack gap="loose">
      <SharedNote uses={places.length} holder="lesson" />
      {parts.length === 0 ? <Text tone="muted">Nothing in this step yet. Add the first thing below.</Text> : null}
      {parts.map((part, i) => (
        <PartEditor
          key={part.id}
          part={part}
          first={i === 0}
          last={i === parts.length - 1}
          questions={quizzes[part.id]}
          uses={part.resource ? resourceUses[part.resource.id] : 0}
        />
      ))}
      <AddToStep stepId={step.id} resources={resources} />
      <ContentActions type="steps" id={step.id} title={step.title} places={places} />
    </Stack>
  );
}
