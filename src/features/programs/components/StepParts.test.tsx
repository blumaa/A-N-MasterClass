import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import type { Part, Resource } from '@/lib/data/types';
import { StepParts } from './StepParts';

vi.mock('../actions', () => ({ submitQuizAction: vi.fn() }));

const pdf: Resource = { id: 'r1', spaceId: 's', kind: 'document', title: 'Safety PDF', text: null, url: null, vimeoId: null, aspect: null, filePath: 'sp/pr/u-checklist.pdf', fileSize: 1_200_000, altText: null, tags: [], inLibrary: false, createdAt: new Date() };
const base: Part = { id: 'p1', stepId: 's1', title: 'Checklist', position: 0, passPercent: null, resource: pdf };

it('links a document to the signed route with its title and size', () => {
  render(<StepParts programSlug="shibari-101" parts={[base]} />);
  expect(screen.getByRole('link', { name: 'Checklist' })).toHaveAttribute('href', '/programs/shibari-101/s1/files/p1');
  expect(screen.getByText('PDF · 1.2 MB')).toBeInTheDocument();
  expect(screen.queryByText(/sp\/pr/)).toBeNull();
});

it('skips a document without a file; untitled shows its library name', () => {
  render(<StepParts programSlug="x" parts={[{ ...base, resource: { ...pdf, filePath: null } }, { ...base, id: 'p2', title: null, resource: { ...pdf, fileSize: null } }]} />);
  expect(screen.getAllByRole('link')).toHaveLength(1);
  expect(screen.getByRole('link', { name: 'Safety PDF' })).toHaveAttribute('href', '/programs/x/s1/files/p2');
  expect(screen.getByText('PDF')).toBeInTheDocument();
});

it('renders a quiz part from its quiz view', () => {
  const quiz: Part = { ...base, id: 'qz', title: 'Check', passPercent: 60, resource: null };
  const question = { id: 'q1', partId: 'qz', prompt: 'Pick one', position: 0, multiple: false, options: [{ id: 'o1', label: 'A' }, { id: 'o2', label: 'B' }] };
  render(<StepParts programSlug="x" parts={[quiz]} quizzes={{ qz: { questions: [question], latest: null } }} />);
  expect(screen.getByRole('group', { name: 'Pick one' })).toBeInTheDocument();
});

it('shows a picture through the signed route, with its description as alt text', () => {
  const picture: Resource = { ...pdf, kind: 'picture', filePath: 'sp/pr/u-tie.jpg', altText: 'A hip harness' };
  const image: Part = { ...base, id: 'im', title: null, resource: picture };
  render(<StepParts programSlug="x" parts={[image, { ...image, id: 'empty', resource: { ...picture, filePath: null } }]} />);
  expect(screen.getAllByRole('img')).toHaveLength(1);
  expect(screen.getByRole('img', { name: 'A hip harness' })).toHaveAttribute('src', '/programs/x/s1/files/im');
});

it('plays an unlisted Vimeo video with its hash', () => {
  const video: Part = { ...base, id: 'v', title: 'Warm-up', resource: { ...pdf, kind: 'video', filePath: null, vimeoId: '123/abc0' } };
  const { container } = render(<StepParts programSlug="x" parts={[video]} />);
  expect(container.querySelector('iframe')).toHaveAttribute('src', 'https://player.vimeo.com/video/123?h=abc0&dnt=1');
});

it('plays audio from the signed route and opens a link in a new tab', () => {
  const audio: Part = { ...base, id: 'au', title: null, resource: { ...pdf, kind: 'audio', title: 'Breathing', filePath: 'sp/a.mp3' } };
  const link: Part = { ...base, id: 'li', title: null, resource: { ...pdf, kind: 'link', title: 'Rope shop', filePath: null, url: 'https://example.com/rope' } };
  render(<StepParts programSlug="x" parts={[audio, link]} />);
  expect(screen.getByLabelText('Breathing')).toHaveAttribute('src', '/programs/x/s1/files/au');
  expect(screen.getByRole('link', { name: /Rope shop/ })).toHaveAttribute('href', 'https://example.com/rope');
});
