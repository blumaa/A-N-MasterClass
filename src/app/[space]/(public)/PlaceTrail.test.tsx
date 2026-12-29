import { render, screen, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { PlaceTrail } from './PlaceTrail';

const path = vi.hoisted(() => ({ now: '/' }));
vi.mock('next/navigation', () => ({ usePathname: () => path.now }));

const show = (now: string) => {
  path.now = now;
  render(<PlaceTrail site="Fiddle" links={[]} />);
  return screen.queryByRole('navigation', { name: 'You are here' });
};

it('inside an area: site and area, both open their page', () => {
  const trail = within(show('/community/circle')!);
  expect(trail.getByRole('link', { name: 'Fiddle' })).toHaveAttribute('href', '/');
  expect(trail.getByRole('link', { name: 'Community' })).toHaveAttribute('href', '/community');
});

it('on the page of the area: the area is not a link', () => {
  const trail = within(show('/blog')!);
  expect(trail.getByText('Blog')).toBeInTheDocument();
  expect(trail.queryByRole('link', { name: 'Blog' })).toBeNull();
});

it('front page: no strip', () => {
  expect(show('/')).toBeNull();
});
