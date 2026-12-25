import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { CatalogItem } from '../api/catalog';
import { CatalogCards } from './CatalogCards';

const item = (kind: CatalogItem['kind'], title: string, price: string | null): CatalogItem => ({
  id: title,
  kind,
  title,
  subtitle: null,
  coverSrc: null,
  price,
  href: `/get/${title}`,
  pageHref: `/page/${title}`,
});

describe('CatalogCards', () => {
  it('says the price and names the way in per kind', () => {
    render(<CatalogCards label="Available" items={[item('program', 'Waltz', '€49.00'), item('coaching', 'Call', 'Free'), item('club', 'Book', 'Free'), item('program', 'Jam', null)]} />);
    expect(screen.getByText('€49.00')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Buy now' })).toHaveAttribute('href', '/get/Waltz');
    expect(screen.getByRole('link', { name: 'Get it free' })).toHaveAttribute('href', '/get/Call');
    expect(screen.getByRole('link', { name: 'Join free' })).toHaveAttribute('href', '/get/Book');
    expect(screen.getByRole('link', { name: 'Open' })).toHaveAttribute('href', '/get/Jam');
  });

  it('mixed grid: names each kind, and a program can be looked at first', () => {
    render(<CatalogCards mixed label="Available here" items={[item('program', 'Waltz', '€49.00'), item('club', 'Book', 'Free')]} />);
    expect(screen.getByText('Program')).toBeInTheDocument();
    expect(screen.getByText('Club')).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'View program' }).map((l) => l.getAttribute('href'))).toEqual(['/page/Waltz']);
  });
});
