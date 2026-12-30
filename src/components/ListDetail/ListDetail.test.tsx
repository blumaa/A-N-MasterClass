import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { BehindItem, ListDetail } from './ListDetail';

let path = '/things';
vi.mock('next/navigation', () => ({ usePathname: () => path, useRouter: () => ({ push: vi.fn() }) }));
const scrollTo = vi.fn();
beforeEach(() => {
  path = '/things';
  scrollTo.mockClear();
  vi.stubGlobal('scrollTo', scrollTo);
  vi.stubGlobal('scrollY', 0);
});

const ui = (single = false) => (
  <>
    <BehindItem itemsUnder="/things/">
      <h1>Things</h1>
    </BehindItem>
    <ListDetail label="Open thing" back={{ href: '/things', name: 'Things' }} itemsUnder="/things/" single={single} list={<button>One</button>}>
      <p>Pane</p>
    </ListDetail>
  </>
);

it('keeps the list beside the open item, with a way back to the list', () => {
  path = '/things/1';
  render(ui());
  expect(screen.getByText('One')).toBeInTheDocument();
  expect(screen.getByRole('region', { name: 'Open thing' })).toHaveTextContent('Pane');
  expect(screen.getByRole('link', { name: 'Back to Things' })).toHaveAttribute('href', '/things');
});

it('nothing open: no way back; an empty list has no pane', () => {
  const { rerender } = render(ui());
  expect(screen.queryByRole('link', { name: 'Back to Things' })).toBeNull();
  expect(screen.getByRole('region', { name: 'Open thing' })).toBeInTheDocument();
  rerender(ui(true));
  expect(screen.queryByRole('region', { name: 'Open thing' })).toBeNull();
});

it('phone: the item starts at its top, going back returns to the same spot of the list', () => {
  const { rerender } = render(ui());
  vi.stubGlobal('scrollY', 640);
  fireEvent.click(screen.getByText('One'));
  path = '/things/1';
  rerender(ui());
  expect(scrollTo).toHaveBeenLastCalledWith({ top: 0, behavior: 'instant' });
  path = '/things';
  rerender(ui());
  expect(scrollTo).toHaveBeenLastCalledWith({ top: 640, behavior: 'instant' });
});
