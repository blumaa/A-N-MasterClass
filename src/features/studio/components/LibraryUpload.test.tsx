import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { requestUploadAction } from '@/components/FileUpload/actions';
import { Toasts } from '@/components/Toasts/Toasts';
import { putFile } from '@/lib/storage/putFile';
import { editContentAction } from '../actions';
import { LibraryUpload } from './LibraryUpload';

vi.mock('../actions', () => ({ editContentAction: vi.fn() }));
vi.mock('@/components/FileUpload/actions', () => ({ requestUploadAction: vi.fn() }));
vi.mock('@/lib/storage/putFile', () => ({ putFile: vi.fn() }));

const save = vi.mocked(editContentAction);
const put = vi.mocked(putFile);
const pick = (...names: string[]) =>
  fireEvent.change(document.querySelector('input[type=file]')!, { target: { files: names.map((n) => new File(['abc'], n)) } });
const sent = (call: number) => Object.fromEntries(save.mock.calls[call]![1].entries());
const show = (stepId?: string) =>
  render(
    <Toasts>
      <LibraryUpload stepId={stepId} />
    </Toasts>,
  );

beforeEach(() => {
  save.mockReset().mockResolvedValue(null);
  put.mockReset().mockResolvedValue(undefined);
  vi.mocked(requestUploadAction).mockReset().mockImplementation(async (r) => ({ ok: true, uploadUrl: 'u', path: `s/library/${r.fileName}` }));
});

describe('LibraryUpload', () => {
  it('turns every dropped file into an item, in order', async () => {
    show('step-1');
    pick('01_Talk.mp3', 'list.pdf');
    await waitFor(() => expect(save).toHaveBeenCalledTimes(2));
    expect(sent(0)).toEqual({ op: 'createResource', kind: 'audio', title: '01 Talk', filePath: 's/library/01_Talk.mp3', fileSize: '3', stepId: 'step-1' });
    expect(sent(1)).toMatchObject({ kind: 'document', title: 'list' });
    expect(await screen.findByText('2 files added')).toBeInTheDocument();
    expect(screen.queryByText('list.pdf')).toBeNull();
  });

  it('says what to do with a video file and still takes the others', async () => {
    show();
    pick('clip.mov', 'a.mp3');
    expect(await screen.findByText(/Put this one on Vimeo/)).toBeInTheDocument();
    await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole('button', { name: /retry/i })).toBeNull();
  });

  it('keeps a failed upload and tries again', async () => {
    put.mockRejectedValueOnce(new Error('Upload failed (502).'));
    show();
    pick('a.mp3');
    expect(await screen.findByText('Upload failed (502).')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /retry/i }));
    await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
  });
});
