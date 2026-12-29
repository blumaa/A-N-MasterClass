import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Product } from '@/lib/data/types';
import type { LibraryItem } from '../api/library';
import { ProgramCards } from './ProgramCards';
import { ProductCardGrid } from '@/components/ProductCard/ProductCard';

const program: Product = {
  id: 'p', spaceId: 's', kind: 'program', slug: 'floorwork', title: 'Floorwork', subtitle: 'Ten weeks',
  status: 'published', position: 0, themeOverride: null, certificates: false, coverPath: 's/site/c.jpg', onFrontPage: true,
};
const item = (over: Partial<LibraryItem> = {}): LibraryItem => ({
  program, completed: 3, total: 10, continueStepId: 'st4', hasAccess: true, ...over,
});
const imageSrc = (path: string) => `https://files.test/${path}`;

const cards = (items: LibraryItem[]) =>
  render(
    <ProductCardGrid label="Programs">
      <ProgramCards items={items} imageSrc={imageSrc} />
    </ProductCardGrid>,
  );

describe('ProgramCards', () => {
  it('shows each program as a card with its cover', () => {
    const { container } = cards([item()]);
    expect(screen.getByRole('list', { name: 'Programs' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Floorwork' })).toBeInTheDocument();
    expect(container.querySelector('img')?.getAttribute('src')).toContain('files.test');
  });

  it('spells out progress so it reads without the bar', () => {
    cards([item()]);
    expect(screen.getByText('3 of 10 steps · 30%')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Continue' })).toHaveAttribute('href', '/programs/floorwork/st4');
  });

  it('offers Start before the first lesson', () => {
    cards([item({ completed: 0 })]);
    expect(screen.getByRole('link', { name: 'Start' })).toBeInTheDocument();
  });

  it('marks each card as a program', () => {
    cards([item()]);
    expect(screen.getByText('Program')).toBeInTheDocument();
  });
});
