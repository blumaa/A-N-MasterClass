import { fireEvent, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { RouteModal } from './RouteModal';

const replace = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace }) }));

it('is open with its content; closing goes to closeHref without a jump', () => {
  render(
    <RouteModal title="Add meeting" closeHref="/studio/clubs/c1?month=2030-01">
      <p>Form here</p>
    </RouteModal>,
  );
  expect(screen.getByRole('dialog', { name: 'Add meeting' })).toHaveTextContent('Form here');
  fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
  expect(replace).toHaveBeenCalledWith('/studio/clubs/c1?month=2030-01', { scroll: false });
});

it('has a Close button', () => {
  render(
    <RouteModal title="Add meeting" closeHref="/back">
      <p>Form here</p>
    </RouteModal>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Close' }));
  expect(replace).toHaveBeenLastCalledWith('/back', { scroll: false });
});

it('renders nothing on the server: a dialog needs the document', () => {
  expect(
    renderToString(
      <RouteModal title="Add meeting" closeHref="/back">
        <p>Form here</p>
      </RouteModal>,
    ),
  ).toBe('');
});
