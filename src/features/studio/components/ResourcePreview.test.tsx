import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Resource } from '@/lib/data/types';
import { fromPlainText } from '@/lib/doc/doc';
import { ResourcePreview } from './ResourcePreview';
import { resource } from './testResource';

const show = (over: Partial<Resource>) => render(<ResourcePreview resource={resource(over)} />).container;
const FILE = '/studio/library/resources/r1/file';

describe('ResourcePreview', () => {
  it('plays audio', () => {
    expect(show({ kind: 'audio', filePath: 'sp/library/u1-talk.mp3' }).querySelector('audio[controls]')).toHaveAttribute('src', `${FILE}?v=u1-talk.mp3`);
  });

  it('plays a video', () => {
    expect(show({ kind: 'video', vimeoId: '123456' }).querySelector('iframe')?.src).toContain('123456');
  });

  it('shows a picture', () => {
    show({ kind: 'picture', filePath: 'sp/library/u1-tie.jpg', altText: 'A hip harness' });
    expect(screen.getByRole('img', { name: 'A hip harness' })).toHaveAttribute('src', `${FILE}?v=u1-tie.jpg`);
  });

  it('opens a document and a link', () => {
    show({ kind: 'document', filePath: 'sp/library/u1-list.pdf' });
    expect(screen.getByRole('link', { name: 'Safety' })).toHaveAttribute('href', `${FILE}?v=u1-list.pdf`);
    show({ kind: 'link', title: 'Shop', url: 'https://a.test' });
    expect(screen.getByRole('link', { name: 'Shop' })).toHaveAttribute('href', 'https://a.test');
  });

  it('shows the text', () => {
    show({ text: fromPlainText('Breathe first.') });
    expect(screen.getByText('Breathe first.')).toBeInTheDocument();
  });

  it.each([
    ['audio', 'No audio file yet.'],
    ['video', 'No video yet.'],
    ['picture', 'No picture yet.'],
    ['document', 'No file yet.'],
    ['link', 'No web address yet.'],
    ['text', 'No text yet.'],
  ] as const)('says what is missing: %s', (kind, message) => {
    show({ kind });
    expect(screen.getByText(message)).toBeInTheDocument();
  });
});
