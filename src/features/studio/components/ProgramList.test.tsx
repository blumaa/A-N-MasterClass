import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { ProgramList } from './ProgramList';

vi.mock('../actions', () => ({ editCurriculumAction: vi.fn() }));

it('puts the create form under a "New program" heading, like New offer', () => {
  render(<ProgramList programs={[]} />);
  expect(screen.getByRole('heading', { level: 2, name: 'New program' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Create program' })).toBeInTheDocument();
});
