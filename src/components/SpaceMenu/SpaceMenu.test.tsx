import { render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SpaceMenu } from './SpaceMenu';

const path = vi.hoisted(() => ({ now: '/' }));
vi.mock('next/navigation', () => ({ usePathname: () => path.now }));
afterEach(() => {
  path.now = '/';
});

const links = [
  { label: 'Blog', href: '/blog' },
  { label: 'Programs', href: '/#offers', under: '/programs' },
];
const row = () => within(screen.getByRole('navigation', { name: 'Alexander' }));

describe('SpaceMenu', () => {
  it('names the space, opens its front page, lists its pages', () => {
    render(<SpaceMenu name="Alexander" links={links} />);
    expect(row().getAllByRole('link').map((l) => [l.textContent, l.getAttribute('href')])).toEqual([
      ['Alexander', '/'],
      ['Blog', '/blog'],
      ['Programs', '/#offers'],
    ]);
  });

  it('front page: the name is marked, no other entry', () => {
    render(<SpaceMenu name="Alexander" links={links} />);
    expect(row().getAllByRole('link', { current: 'page' }).map((l) => l.textContent)).toEqual(['Alexander']);
  });

  it('marks an entry whose pages live elsewhere: Programs lists on the front page', () => {
    path.now = '/programs/first/step';
    render(<SpaceMenu name="Alexander" links={links} />);
    expect(row().getAllByRole('link', { current: 'page' }).map((l) => l.textContent)).toEqual(['Programs']);
  });

  it('logo in place of the name', () => {
    render(<SpaceMenu name="Alexander" logoSrc="/logo.png" links={[]} />);
    expect(row().getByRole('link', { name: 'Alexander' }).querySelector('img')).toHaveAttribute('src', expect.stringContaining('logo.png'));
  });

  it('name already in the row above: only the pages; no pages, no row', () => {
    const { rerender } = render(<SpaceMenu name="Alexander" links={links} nameAbove />);
    expect(row().getAllByRole('link').map((l) => l.textContent)).toEqual(['Blog', 'Programs']);
    rerender(<SpaceMenu name="Alexander" links={[]} nameAbove />);
    expect(screen.queryByRole('navigation')).toBeNull();
  });
});
