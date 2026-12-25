import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { CatalogItem, CatalogSpace } from '../api/catalog';
import { Discover } from './Discover';

const item = (id: string, price: string | null, href: string): CatalogItem => ({
  id,
  kind: 'program',
  title: id,
  subtitle: null,
  coverSrc: null,
  price,
  href,
  pageHref: `/page/${id}`,
});

const fiddle: CatalogSpace = {
  slug: 'fiddle',
  name: 'Old-Time Fiddle',
  address: 'https://fiddle.vercel.app',
  siteHref: 'https://fiddle.vercel.app',
  logoSrc: null,
  tabs: [
    { kind: 'program', owned: [item('Jam Survival', null, '/open/fiddle?next=%2Fprograms%2Fjam')], available: [item('Double Stops', '€49.00', 'https://fiddle.vercel.app/checkout/ds')] },
    { kind: 'coaching', owned: [], available: [item('Private Lessons', '€80.00', 'https://fiddle.vercel.app/checkout/pl')] },
  ],
};
const banjo: CatalogSpace = {
  slug: 'banjo',
  name: 'Banjo',
  address: 'https://banjo.vercel.app',
  siteHref: 'https://banjo.vercel.app',
  logoSrc: null,
  tabs: [{ kind: 'coaching', owned: [], available: [item('Pickers', 'Free', 'https://banjo.vercel.app/checkout/pickers')] }],
};

describe('Discover', () => {
  it('lists spaces; the first is open with its tabs', () => {
    render(<Discover spaces={[fiddle, banjo]} signInHref="/login" />);
    const chooser = screen.getByRole('group', { name: 'Spaces' });
    expect(within(chooser).getByRole('button', { name: /Old-Time Fiddle/ })).toHaveAttribute('aria-pressed', 'true');
    expect(within(chooser).getByRole('button', { name: /Banjo/ })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('heading', { name: 'Old-Time Fiddle', level: 2 })).toBeInTheDocument();
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual(['Programs', 'Coaching']);
    expect(screen.getByRole('link', { name: /Visit site/ })).toHaveAttribute('href', 'https://fiddle.vercel.app');
  });

  it('programs tab: owned items open, available items buy on the space checkout, both in a new tab', () => {
    render(<Discover spaces={[fiddle]} signInHref="/login" />);
    const yours = screen.getByRole('region', { name: 'Yours' });
    expect(within(yours).getByRole('link', { name: /Open/ })).toHaveAttribute('href', '/open/fiddle?next=%2Fprograms%2Fjam');
    const available = screen.getByRole('region', { name: 'Available' });
    expect(within(available).getByText('€49.00')).toBeInTheDocument();
    const buy = within(available).getByRole('link', { name: /Buy now/ });
    expect(buy).toHaveAttribute('href', 'https://fiddle.vercel.app/checkout/ds');
    expect(buy).toHaveAttribute('target', '_blank');
  });

  it('switching tab and space', () => {
    render(<Discover spaces={[fiddle, banjo]} signInHref="/login" />);
    fireEvent.click(screen.getByRole('tab', { name: 'Coaching' }));
    expect(screen.getByRole('link', { name: /Buy now/ })).toHaveAttribute('href', 'https://fiddle.vercel.app/checkout/pl');

    fireEvent.click(screen.getByRole('button', { name: /Banjo/ }));
    expect(screen.getByRole('heading', { name: 'Banjo', level: 2 })).toBeInTheDocument();
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual(['Coaching']);
    expect(screen.getByRole('link', { name: /Get it free/ })).toHaveAttribute('href', 'https://banjo.vercel.app/checkout/pickers');
  });

  it('clubs tab: join for free, not buy (G32)', () => {
    render(<Discover spaces={[{ ...banjo, tabs: [{ kind: 'club', owned: [], available: [{ ...item('Book club', 'Free', 'https://banjo.vercel.app/clubs/book'), kind: 'club' }] }] }]} />);
    expect(screen.getByRole('tab', { name: 'Clubs' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Join free/ })).toHaveAttribute('href', 'https://banjo.vercel.app/clubs/book');
  });

  it('signed out: invites sign in to see what you own', () => {
    render(<Discover spaces={[banjo]} signInHref="/login" />);
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');
  });

  it('signed in: no sign-in invite', () => {
    render(<Discover spaces={[banjo]} />);
    expect(screen.queryByRole('link', { name: 'Sign in' })).toBeNull();
  });

  it('space with nothing yet: points to its site', () => {
    render(<Discover spaces={[{ ...banjo, tabs: [] }]} />);
    expect(screen.getByText('Nothing here yet.')).toBeInTheDocument();
    expect(screen.queryByRole('tab')).toBeNull();
  });

  it('no spaces: empty state', () => {
    render(<Discover spaces={[]} />);
    expect(screen.getByText('No spaces yet')).toBeInTheDocument();
  });
});
