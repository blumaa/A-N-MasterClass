import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Part, Resource } from '@/lib/data/types';
import { Toasts } from '@/components/Toasts/Toasts';
import { PartEditor } from './PartEditor';
import { resource } from './testResource';

vi.mock('../actions', () => ({ editContentAction: vi.fn() }));
vi.mock('@/components/FileUpload/actions', () => ({ requestUploadAction: vi.fn() }));

const part = (over: Partial<Part> = {}): Part => ({ id: 'p1', stepId: 's1', position: 0, title: null, passPercent: null, resource: resource(), ...over });
type Props = Partial<React.ComponentProps<typeof PartEditor>>;
const show = (p: Part, props: Props = {}) => render(<PartEditor part={p} first last {...props} />, { wrapper: Toasts });
const showResource = (over: Partial<Resource>, props?: Props) => show(part({ resource: resource(over) }), props);
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const hidden = (name: string) => document.querySelector<HTMLInputElement>(`input[type="hidden"][name="${name}"]`);

describe('PartEditor shows the content', () => {
  it('plays audio in place, with no form open', () => {
    const { container } = showResource({ kind: 'audio', filePath: 'sp/library/x-breath.mp3' });
    expect(container.querySelector('audio')).not.toBeNull();
    expect(screen.queryByLabelText(/Heading/)).toBeNull();
  });

  it('says what is missing', () => {
    showResource({ kind: 'audio' });
    expect(screen.getByText('No audio file yet.')).toBeInTheDocument();
  });

  it('is named by its heading, else by the content', () => {
    show(part({ title: 'Read this' }));
    expect(screen.getByRole('heading', { name: 'Read this' })).toBeInTheDocument();
  });
});

describe('PartEditor edit dialog', () => {
  it('edits the heading and the library content in one form', () => {
    show(part({ title: 'Read this', resource: resource({ kind: 'link', url: 'https://a.test' }) }));
    press('Edit Read this');
    expect(screen.getByLabelText(/Heading/)).toHaveAttribute('name', 'heading');
    expect(screen.getByLabelText(/Name/)).toHaveValue('Safety');
    expect(screen.getByLabelText(/Web address/)).toHaveValue('https://a.test');
  });

  it('keeps the current file and shows its size', () => {
    showResource({ kind: 'document', filePath: 'sp/library/x-safety.pdf', fileSize: 2048 });
    press('Edit Safety');
    expect(hidden('filePath')?.value).toBe('sp/library/x-safety.pdf');
    expect(hidden('fileSize')?.value).toBe('2048');
    expect(screen.getByText(/Current file: x-safety\.pdf/)).toBeInTheDocument();
  });

  it('asks for the picture description', () => {
    showResource({ kind: 'picture', filePath: 'sp/library/x-tie.jpg', altText: 'A hip harness' });
    press('Edit Safety');
    expect(screen.getByLabelText(/Picture description/)).toHaveValue('A hip harness');
  });

  it.each([
    [1, 0],
    [3, 1],
  ])('used in %i steps: %i warnings', (uses, warnings) => {
    showResource({}, { uses });
    press('Edit Safety');
    expect(screen.queryAllByText('Used in 3 steps. Changes show in all of them.')).toHaveLength(warnings);
  });
});

describe('PartEditor menu', () => {
  it.each([
    ['removes content from the step', part(), 'Safety', 'Remove from step'],
    ['deletes a quiz', part({ resource: null }), 'Quiz', 'Delete quiz'],
  ])('%s', async (_, p, name, item) => {
    show(p);
    press(`More for ${name}`);
    expect(await screen.findByRole('menuitem', { name: item })).toBeInTheDocument();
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
  const quiz = part({ passPercent: 80, resource: null });

  it('lists questions with the right answers and the pass mark', () => {
    show(quiz, { questions: [question] });
    expect(screen.getByText('1. Which tool?')).toBeInTheDocument();
    expect(screen.getByText('Shears')).toHaveTextContent('Correct');
    expect(screen.getByText('Glue')).not.toHaveTextContent('Correct');
    expect(screen.getByText('Pass mark 80%')).toBeInTheDocument();
    press('Edit Quiz');
    expect(screen.getByLabelText(/Pass mark/)).toHaveValue(80);
  });

  it('edits a question with its key', () => {
    show(quiz, { questions: [question] });
    press('Edit question 1');
    const form = screen.getByLabelText('Question').closest('form')!;
    expect(hidden('partId')?.value).toBe('p1');
    expect(form.querySelector<HTMLInputElement>('input[name="questionId"]')?.value).toBe('q1');
    const correct = [...form.querySelectorAll<HTMLInputElement>('input[name="correct"]')];
    expect(correct.map((c) => c.checked)).toEqual([true, false, false, false, false, false]);
    expect(form.querySelectorAll('input[name="option"]')).toHaveLength(6);
  });

  it('adds a question to an empty quiz', () => {
    show(part({ resource: null }));
    expect(screen.getByText('No questions yet.')).toBeInTheDocument();
    press('Add question');
    expect(screen.getByLabelText('Question')).toHaveValue('');
  });
});
