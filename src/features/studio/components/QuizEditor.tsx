// Studio quiz questions (G26): the list with right answers marked; a dialog edits or adds one. The form posts
// the prompt, fixed answer rows (blank rows drop) and ticked `correct` boxes carrying their row index.
// More than one correct answer makes the question a checkbox question.
import { DialogButton } from '@/components/Dialog/DialogButton';
import { Badge, Checkbox, Field, Input, Stack, Text } from '@/components/ui/mds';
import type { EditorQuestion } from '../api/curriculum';
import { CommandForm } from './CommandForm';
import styles from './Curriculum.module.css';

const ROWS = 6;

function AnswerRows({ options }: { options: EditorQuestion['options'] }) {
  const count = Math.max(ROWS, options.length);
  return (
    <Stack gap="tight">
      <Text tone="muted" variant="note">
        Tick every correct answer. Two or more correct answers show as checkboxes. Blank answers are left out.
      </Text>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={styles.answer}>
          <Field label={`Answer ${i + 1}`}>
            <Input name="option" defaultValue={options[i]?.label ?? ''} />
          </Field>
          <Checkbox name="correct" value={String(i)} label="Correct" defaultChecked={options[i]?.correct ?? false} />
        </div>
      ))}
    </Stack>
  );
}

function QuestionForm({ partId, question }: { partId: string; question: EditorQuestion | null }) {
  return (
    <CommandForm fields={{ op: 'saveQuestion', partId, questionId: question?.id ?? '' }} submit="Save question">
      <Field label="Question">
        <Input name="prompt" defaultValue={question?.prompt ?? ''} required />
      </Field>
      <AnswerRows options={question?.options ?? []} />
    </CommandForm>
  );
}

export function QuizEditor({ partId, questions }: { partId: string; questions: EditorQuestion[] }) {
  return (
    <Stack gap="base">
      {questions.length === 0 ? (
        <Text tone="muted">No questions yet.</Text>
      ) : (
        <ol className={styles.steps}>
          {questions.map((q, i) => (
            <li key={q.id} className={styles.step}>
              <div className={styles.name}>
                <Text variant="label">{`${i + 1}. ${q.prompt}`}</Text>
                <ul className={styles.answers}>
                  {q.options.map((o) => (
                    <li key={o.id} className={styles.head}>
                      {o.label}
                      {o.correct ? <Badge tone="success">Correct</Badge> : null}
                    </li>
                  ))}
                </ul>
              </div>
              <span className={styles.tools}>
                <DialogButton icon="edit" label={`Edit question ${i + 1}`}>
                  <QuestionForm partId={partId} question={q} />
                </DialogButton>
                <CommandForm
                  inline
                  icon="close"
                  fields={{ op: 'deleteQuestion', questionId: q.id }}
                  submit={`Delete question ${i + 1}`}
                  done="Deleted"
                  confirm={{ title: 'Delete this question?', description: q.prompt }}
                />
              </span>
            </li>
          ))}
        </ol>
      )}
      <div>
        <DialogButton label="Add question" variant="secondary">
          <QuestionForm partId={partId} question={null} />
        </DialogButton>
      </div>
    </Stack>
  );
}
