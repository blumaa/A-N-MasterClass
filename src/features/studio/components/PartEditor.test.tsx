import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Part, Resource } from '@/lib/data/types';
import { PartEditor } from './PartEditor';
import { resource } from './testResource';

vi.mock('../actions', () => ({ editContentAction: vi.fn() }));
vi.mock('@/components/FileUpload/actions', () => ({ requestUploadAction: vi.fn() }));
vi.mock('@/components/ImageUpload/actions', () => ({ requestImageUploadAction: vi.fn() }));

const part = (over: Partial<Part> = {}): Part => ({ id: 'p1', stepId: 's1', position: 0, title: null, passPercent: null, resource: resource(), ...over });
const show = (over: Partial<Resource>, uses = 1) => render(<PartEditor part={part({ resource: resource(over) })} first last uses={uses} />);

const hidden = (container: HTMLElement, name: string) =>
  container.querySelector<HTMLInputElement>(`input[type="hidden"][name="${name}"]`);

describe('PartEditor file blocks', () => {
  it('keeps the current document and shows its size', () => {
    const { container } = show({ kind: 'document', filePath: 'sp/library/x-safety.pdf', fileSize: 2048 });
    expect(hidden(container, 'filePath')?.value).toBe('sp/library/x-safety.pdf');
    expect(hidden(container, 'fileSize')?.value).toBe('2048');
    expect(screen.getByText(/Current file: x-safety\.pdf/)).toBeInTheDocument();
  });

  it('starts empty for new audio', () => {
    const { container } = show({ kind: 'audio' });
    expect(hidden(container, 'filePath')?.value).toBe('');
    expect(screen.getByText('Audio')).toBeInTheDocument();
  });

  it('previews the picture through the Studio file route and asks for its description', () => {
    show({ kind: 'picture', filePath: 'sp/library/x-tie.jpg', altText: 'A hip harness' });
    expect(screen.getByRole('img', { name: 'Image preview' })).toHaveAttribute('src', '/studio/library/resources/r1/file');
    expect(screen.getByLabelText(/Picture description/)).toHaveValue('A hip harness');
  });
});

describe('PartEditor block', () => {
  it('edits the heading and the library content in one form', () => {
    render(<PartEditor part={part({ title: 'Read this', resource: resource({ kind: 'link', url: 'https://a.test' }) })} first last />);
    expect(screen.getByLabelText(/Heading/)).toHaveAttribute('name', 'heading');
    expect(screen.getByLabelText(/Name/)).toHaveValue('Safety');
    expect(screen.getByLabelText(/Web address/)).toHaveValue('https://a.test');
  });

  it('warns only when other steps use it too', () => {
    const { unmount } = show({}, 1);
    expect(screen.queryByText(/Used in/)).toBeNull();
    unmount();
    show({}, 3);
    expect(screen.getByText('Used in 3 steps. Changes show in all of them.')).toBeInTheDocument();
  });

  it('removes content from the step but deletes a quiz', () => {
    const { unmount } = show({});
    expect(screen.getByRole('button', { name: 'Remove from step' })).toBeInTheDocument();
    unmount();
    render(<PartEditor part={part({ resource: null })} first last />);
    expect(screen.getByRole('button', { name: 'Delete quiz' })).toBeInTheDocument();
  });
});

describe('PartEditor quiz block', () => {
  const question = {
    id: 'q1',
    partId: 'p1',
    prompt: 'Which tool?',
    position: 0,
    multiple: false,
    options: [
      { id: 'o1', label: 'Shears', correct: true },
      { id: 'o2', label: 'Glue', correct: false },
    ],
  };

  it('edits the pass mark and each question with its key', () => {
    const { container } = render(<PartEditor part={part({ passPercent: 80, resource: null })} first last questions={[question]} />);
    expect(screen.getByLabelText('Pass mark (%)')).toHaveValue(80);
    const prompts = screen.getAllByLabelText('Question') as HTMLInputElement[];
    expect(prompts.map((p) => p.value)).toEqual(['Which tool?', '']);
    const firstForm = prompts[0]!.closest('form')!;
    expect(firstForm.querySelector<HTMLInputElement>('input[name="questionId"]')?.value).toBe('q1');
    const correct = [...firstForm.querySelectorAll<HTMLInputElement>('input[name="correct"]')];
    expect(correct.map((c) => [c.value, c.checked])).toEqual([
      ['0', true],
      ['1', false],
      ['2', false],
      ['3', false],
      ['4', false],
      ['5', false],
    ]);
    expect(firstForm.querySelectorAll('input[name="option"]')).toHaveLength(6);
    expect(screen.getByRole('button', { name: 'Delete question' })).toBeInTheDocument();
    expect(hidden(container, 'op')).not.toBeNull();
  });

  it('offers an empty add form when the quiz has no questions', () => {
    render(<PartEditor part={part({ resource: null })} first last />);
    expect(screen.getByRole('button', { name: 'Add question' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete question' })).toBeNull();
  });
});
