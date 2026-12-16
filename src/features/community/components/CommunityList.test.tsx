import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { CommunityList } from './CommunityList';

type Item = Parameters<typeof CommunityList>[0]['communities'][number];

it('one community (G31): links to it, no create form', () => {
  render(<CommunityList communities={[{ id: 'c1', slug: 'porch', title: 'Porch', status: 'draft' } as Item]} />);
  expect(screen.getByRole('link', { name: /Porch/ })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Add community' })).toBeNull();
});
