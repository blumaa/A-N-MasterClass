import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { CatalogItem } from '../api/catalog';
import { OfferPanel } from './OfferPanel';

const offer: CatalogItem = {
  id: 'p', kind: 'coaching', title: 'One to one', subtitle: null, coverSrc: null, price: '€50.00', owned: false, buyHref: '/checkout/one', pageHref: '/coaching/one',
};

describe('OfferPanel', () => {
  it('price, what you get, one Buy button', () => {
    render(<OfferPanel offer={offer} gain="Book your sessions here." />);
    expect(screen.getByText('€50.00')).toBeInTheDocument();
    expect(screen.getByText('Book your sessions here.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Buy now' })).toHaveAttribute('href', '/checkout/one');
  });

  it('nothing to buy: says so, no button', () => {
    render(<OfferPanel offer={null} gain="x" />);
    expect(screen.getByText('Not for sale right now')).toBeInTheDocument();
    expect(screen.queryByRole('link')).toBeNull();
  });
});
