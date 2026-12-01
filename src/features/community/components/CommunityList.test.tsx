import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { CommunityList } from './CommunityList';

vi.mock('../actions', () => ({ editCommunityAction: vi.fn() }));

it('puts the create form under a "New community" heading, like New offer', () => {
  render(<CommunityList communities={[]} />);
  expect(screen.getByRole('heading', { level: 2, name: 'New community' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Add community' })).toBeInTheDocument();
});
