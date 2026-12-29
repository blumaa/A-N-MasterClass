import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Toasts } from '@/components/Toasts/Toasts';
import type { Curriculum } from '../api/curriculum';
import { CurriculumEditor } from './CurriculumEditor';

const action = vi.hoisted(() => vi.fn(async (_prev: unknown, _form: FormData) => null));
vi.mock('../actions', () => ({ editContentAction: action }));
beforeEach(() => action.mockClear());

const step = { id: 's1', spaceId: 'sp', title: 'Hip knot', description: null, status: 'published' as const };
const lesson = { id: 'l1', spaceId: 'sp', title: 'Basics', description: null, status: 'draft' as const };
const data = (over: Partial<Curriculum> = {}): Curriculum => ({
  program: {
    id: 'p', spaceId: 'sp', kind: 'program', slug: 'ropes', title: 'Ropes', subtitle: null, status: 'published',
    position: 0, themeOverride: null, certificates: true, coverPath: null, onFrontPage: true,
  },
  lessons: [
    {
      id: 'pl1', programId: 'p', position: 0, lesson, unlockAfterStepId: null, unlockQuizPartId: null,
      releaseAfterDays: 3, releaseAt: null, steps: [{ id: 'ls1', lessonId: 'l1', position: 0, step }], quizzes: [],
    } as Curriculum['lessons'][number],
  ],
  freeLessons: [],
  librarySteps: [],
  lessonUses: {},
  ...over,
});
const show = (over?: Partial<Curriculum>) => render(<CurriculumEditor curriculum={data(over)} />, { wrapper: Toasts });
const sent = () => Object.fromEntries(action.mock.calls[0]?.[1] ?? []);

describe('CurriculumEditor', () => {
  it('is a short outline: no fields until asked', () => {
    show();
    expect(screen.getByRole('link', { name: 'Hip knot' })).toHaveAttribute('href', '/studio/programs/ropes/steps/s1');
    expect(screen.getByText('Opens 3 days after joining')).toBeInTheDocument();
    expect(screen.queryAllByRole('textbox')).toHaveLength(0);
    expect(screen.getByText('Draft')).toBeInTheDocument();
    expect(screen.queryByText('Published')).toBeNull();
  });

  it('publishes a lesson from its menu', async () => {
    show();
    fireEvent.click(screen.getByRole('button', { name: 'More for Basics' }));
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Publish' }));
    await waitFor(() => expect(action).toHaveBeenCalled());
    expect(sent()).toEqual({ op: 'updateLesson', lessonId: 'l1', status: 'published' });
  });

  it('adds a new step to the lesson', async () => {
    show();
    fireEvent.click(screen.getByRole('button', { name: 'Add step' }));
    fireEvent.input(screen.getByLabelText('New step title'), { target: { value: 'Chest' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create step' }));
    await waitFor(() => expect(action).toHaveBeenCalled());
    expect(sent()).toEqual({ op: 'createStep', lessonId: 'l1', title: 'Chest' });
  });

  it('starts an empty program with one clear action', () => {
    show({ lessons: [] });
    expect(screen.getByText('No lessons yet')).toBeInTheDocument();
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Add lesson']);
  });
});
