import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { CommunityList } from './CommunityList';

vi.mock('../actions', () => ({ editCommunityAction: vi.fn() }));

it('puts the create form under a "New community" heading, like New offer', () => {
  render(<CommunityList communities={[]} />);
  expect(screen.getByRole('heading', { level: 2, name: 'New community' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Add community' })).toBeInTheDocument();
});

it('one community per space (G29): no create form once the space has one', () => {
  const c = { id: 'c1', slug: 'porch', title: 'Porch', status: 'draft' } as Parameters<typeof CommunityList>[0]['communities'][number];
  render(<CommunityList communities={[c]} />);
  expect(screen.queryByRole('heading', { name: 'New community' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Add community' })).toBeNull();
});
