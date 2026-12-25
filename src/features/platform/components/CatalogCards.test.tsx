import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { CatalogItem } from '../api/catalog';
import { actionLabel, CatalogCards } from './CatalogCards';

const item = (kind: CatalogItem['kind'], title: string, price: string): CatalogItem => ({
  id: title,
  kind,
  title,
  subtitle: null,
  coverSrc: null,
  price,
  owned: false,
  buyHref: `/buy/${title}`,
  pageHref: `/page/${title}`,
});

describe('CatalogCards', () => {
  it('says the price and has one link: the item page', () => {
    render(<CatalogCards label="Programs" items={[item('program', 'Waltz', '€49.00')]} />);
    expect(screen.getByText('€49.00')).toBeInTheDocument();
    expect(screen.getAllByRole('link').map((l) => [l.textContent, l.getAttribute('href')])).toEqual([['Waltz', '/page/Waltz']]);
    expect(screen.queryByText('Program')).toBeNull();
  });

  it('mixed grid names the kind', () => {
    render(<CatalogCards mixed label="Also available" items={[item('program', 'Waltz', '€49.00'), item('club', 'Book', 'Free')]} />);
    expect(screen.getByText('Program')).toBeInTheDocument();
    expect(screen.getByText('Club')).toBeInTheDocument();
  });

  it('button text of the item page per kind', () => {
    expect([item('program', 'a', '€49.00'), item('coaching', 'b', 'Free'), item('club', 'c', 'Free')].map(actionLabel)).toEqual(['Buy now', 'Get it free', 'Join free']);
  });
});
