import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { NewProgram, ProgramList } from './ProgramList';

vi.mock('../actions', () => ({ editContentAction: vi.fn() }));

it('asks only for a title, in a dialog', () => {
  render(<NewProgram />);
  expect(screen.queryByLabelText('Title')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'New program' }));
  expect(screen.getByLabelText('Title')).toBeRequired();
  expect(screen.getAllByRole('textbox')).toHaveLength(1);
  expect(screen.getByRole('button', { name: 'Create program' })).toBeInTheDocument();
});

it('says what a program is when there are none', () => {
  render(<ProgramList programs={[]} />);
  expect(screen.getByText('No programs yet')).toBeInTheDocument();
});
