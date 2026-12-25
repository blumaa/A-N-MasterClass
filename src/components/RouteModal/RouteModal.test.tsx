import { fireEvent, render, screen } from '@testing-library/react';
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
