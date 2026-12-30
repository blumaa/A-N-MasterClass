import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { requestUploadAction } from '@/components/FileUpload/actions';
import type { Resource } from '@/lib/data/types';
import { editContentAction } from '../actions';
import { ResourceEditor } from './ResourceEditor';
import { resource } from './testResource';

vi.mock('../actions', () => ({ editContentAction: vi.fn(async () => null) }));
vi.mock('@/components/FileUpload/actions', () => ({ requestUploadAction: vi.fn() }));
vi.mock('@/lib/storage/putFile', () => ({ putFile: vi.fn(async () => undefined) }));

const save = vi.mocked(editContentAction);
beforeEach(() => save.mockClear());
const show = (over: Partial<Resource>) =>
  render(<ResourceEditor data={{ resource: resource(over), places: [], memberLibraryOn: false }} />).container;

describe('ResourceEditor', () => {
  it('opens with the content itself', () => {
    const page = show({ kind: 'audio', filePath: 'sp/library/u1-talk.mp3', fileSize: 9 });
    const player = page.querySelector('audio')!;
    expect(player.compareDocumentPosition(screen.getByLabelText(/Name/))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('saves a finished upload by itself', async () => {
    vi.mocked(requestUploadAction).mockResolvedValue({ ok: true, uploadUrl: 'u', path: 'sp/library/u2-new.mp3' });
    const page = show({ kind: 'audio' });
    fireEvent.change(page.querySelector('input[type=file]')!, { target: { files: [new File(['abcd'], 'new.mp3')] } });
    await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    const form = save.mock.calls[0]![1];
    expect(Object.fromEntries(form)).toMatchObject({ op: 'updateResource', resourceId: 'r1', filePath: 'sp/library/u2-new.mp3', fileSize: '4' });
  });
});
