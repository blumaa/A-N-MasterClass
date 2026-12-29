'use client';
// Post page: the author adds photos to a post (up to the post's 10). Starts over once saved.
import { useFormAction } from '@/components/forms/useFormAction';
import { useState } from 'react';
import type { ActionState, FormAction } from '@/components/ActionForm/ActionForm';
import { Button, Text } from '@/components/ui/mds';
import styles from '@/components/ActionForm/ActionForm.module.css';
import { CommunityFiles, type FilesState } from './CommunityFiles';

type Props = { action: FormAction; postId: string; channelId: string; room: number };

export function PhotoAdder({ action, postId, channelId, room }: Props) {
  const [round, setRound] = useState(0);
  const [files, setFiles] = useState<FilesState>({ ready: 0, busy: false });
  const { state, pending, form } = useFormAction(async (prev: ActionState, form: FormData) => {
    const result = await action(prev, form);
    if (result === null) setRound((n) => n + 1);
    return result;
  }, null, { resetWhen: (s) => s === null });
  return (
    <form {...form} className={styles.stacked}>
      <input type="hidden" name="op" value="addPostPhotos" />
      <input type="hidden" name="postId" value={postId} />
      <CommunityFiles key={round} kind="photo" target="channel" id={channelId} max={room} onChange={setFiles} />
      {files.ready > 0 || files.busy ? (
        <div>
          <Button type="submit" size="sm" loading={pending} disabled={files.busy}>
            Save photos
          </Button>
        </div>
      ) : null}
      {state ? (
        <Text role="alert" tone="danger" variant="note">
          {state.message}
        </Text>
      ) : null}
    </form>
  );
}
