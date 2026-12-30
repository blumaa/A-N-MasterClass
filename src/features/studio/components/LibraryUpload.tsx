'use client';
// Drop files, done: each one uploads and becomes a library item by itself. Type and name come from the file.
// In a step, it also lands in that step.
import { useRef, useState } from 'react';
import { messageOf, UPLOAD_LABELS, uploadFile } from '@/components/FileUpload/uploadFile';
import { useLeaveWarning } from '@/components/forms/useLeaveWarning';
import { FileDrop, Stack, UploadProgress, useToast } from '@/components/ui/mds';
import { formOf } from '@/lib/forms/formOf';
import { editContentAction } from '../actions';
import { newFile } from '../newFile';
import { studioLibraryHref } from '../paths';

type Entry = { id: number; file: File; percent: number; error?: string; /** The file itself is the problem: no retry. */ refused?: boolean };

export function LibraryUpload({ stepId = '', label = 'Drop files here, or choose them' }: { stepId?: string; label?: string }) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const nextId = useRef(0);
  const { toast } = useToast();
  // In the library list it lives on while items open beside it.
  useLeaveWarning(entries.some((e) => !e.error), { keptUnder: stepId ? undefined : studioLibraryHref });

  const update = (id: number, change: Partial<Entry>) => setEntries((all) => all.map((e) => (e.id === id ? { ...e, ...change } : e)));
  const drop = (id: number) => setEntries((all) => all.filter((e) => e.id !== id));

  async function send({ id, file }: Entry): Promise<boolean> {
    const made = newFile(file.name);
    if (!made.ok) {
      update(id, { error: made.message, refused: true });
      return false;
    }
    update(id, { percent: 0, error: undefined });
    try {
      const stored = await uploadFile(made.kind, file, (percent) => update(id, { percent }));
      const fields = { op: 'createResource', kind: made.kind, title: made.title, filePath: stored.path, fileSize: String(stored.bytes), stepId };
      const refusal = await editContentAction(null, formOf(fields));
      if (refusal) throw new Error(refusal.message);
      drop(id);
      return true;
    } catch (error) {
      update(id, { error: messageOf(error) });
      return false;
    }
  }

  /** One after the other: they keep the order they were dropped in. */
  async function sendAll(batch: Entry[]) {
    let added = 0;
    for (const entry of batch) if (await send(entry)) added += 1;
    if (added > 0) toast({ title: added === 1 ? 'Added' : `${added} files added`, tone: 'success' });
  }

  function take(files: File[]) {
    const batch = files.map((file) => ({ id: nextId.current++, file, percent: 0 }));
    setEntries((all) => [...all, ...batch]);
    void sendAll(batch);
  }

  return (
    <Stack gap="tight">
      <FileDrop multiple label={label} hint="Audio, pictures, PDFs and other documents." onFiles={take} />
      {entries.map((e) => (
        <UploadProgress
          key={e.id}
          name={e.file.name}
          labels={UPLOAD_LABELS}
          status={e.error ? 'error' : e.percent === 100 ? 'processing' : 'uploading'}
          value={e.percent}
          error={e.error}
          onRetry={e.error && !e.refused ? () => void sendAll([e]) : undefined}
          onRemove={e.error ? () => drop(e.id) : undefined}
        />
      ))}
    </Stack>
  );
}
