'use client';
// Post / comment / chat box with @mentions. Posts the markup as `body`; clears once the server accepts.
// With `files`, photos (posts) or one attachment (chat) ride along as hidden fields; a chat line
// may be a file alone, a post still needs text.
import { useFormAction } from '@/components/forms/useFormAction';
import { useState } from 'react';
import { Button, Text } from '@mond-design-system/react';
import type { ActionState, FormAction } from '@/components/ActionForm/ActionForm';
import { MentionTextarea } from '@/components/mentions/MentionTextarea';
import type { MentionOption } from '@/lib/mentions/markup';
import { CommunityFiles, type CommunityFilesProps, type FilesState } from './CommunityFiles';
import styles from './community.module.css';

export type ComposerFiles = Omit<CommunityFilesProps, 'onChange'>;

export type ComposerProps = {
  action: FormAction;
  fields: Record<string, string>;
  members: readonly MentionOption[];
  submit: string;
  label: string;
  placeholder?: string;
  rows?: number;
  files?: ComposerFiles;
  /** Typing indicator hooks (chat). Edit = typing; empty box, blur or send = stop. */
  onType?: () => void;
  onStop?: () => void;
  /** Called once the server accepted the post (reply box hides itself). */
  onSent?: () => void;
};

const NO_FILES: FilesState = { ready: 0, busy: false };

export function Composer({ action, fields, members, submit, label, placeholder, rows = 3, files, onType, onStop, onSent }: ComposerProps) {
  const [value, setValue] = useState('');
  const [round, setRound] = useState(0);
  const [attached, setAttached] = useState(NO_FILES);
  const { state, pending, form } = useFormAction(async (prev: ActionState, form: FormData) => {
    onStop?.();
    const result = await action(prev, form);
    if (result === null) {
      setValue('');
      setRound((n) => n + 1);
      onSent?.();
    }
    return result;
  }, null, { resetWhen: (s) => s === null });
  const fileOnly = files?.kind === 'attachment' && attached.ready > 0;
  const empty = value.trim() === '' && !fileOnly;
  const edit = (next: string) => {
    setValue(next);
    if (next.trim() === '') onStop?.();
    else onType?.();
  };
  return (
    <form {...form} className={styles.composer}>
      {Object.entries(fields).map(([name, v]) => (
        <input key={name} type="hidden" name={name} value={v} />
      ))}
      <input type="hidden" name="body" value={value} />
      <MentionTextarea value={value} onChange={edit} onBlur={onStop} members={members} rows={rows} placeholder={placeholder} aria-label={label} />
      <div className={styles.tools}>
        {files ? <CommunityFiles key={round} {...files} onChange={setAttached} /> : <span />}
        <Button type="submit" size="sm" loading={pending} disabled={empty || attached.busy}>
          {submit}
        </Button>
      </div>
      {state ? (
        <Text role="alert" tone="danger" variant="note">
          {state.message}
        </Text>
      ) : null}
    </form>
  );
}
