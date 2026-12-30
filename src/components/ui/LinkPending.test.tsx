import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LinkPending } from './LinkPending';

const status = vi.hoisted(() => ({ pending: false }));
vi.mock('next/link', () => ({ useLinkStatus: () => status }));

const line = () => document.body.querySelector(':scope > [data-link-pending]');

describe('LinkPending', () => {
  beforeEach(() => {
    status.pending = false;
  });

  it('draws nothing at rest', () => {
    render(<LinkPending />);
    expect(line()).toBeNull();
  });

  it('draws the line in body while the page loads, and takes it away after', () => {
    status.pending = true;
    const link = (key: string) => (
      <p>
        Clubs
        <LinkPending key={key} />
      </p>
    );
    const { rerender } = render(link('before'));
    expect(screen.getByText('Clubs')).toHaveTextContent(/^Clubs$/);
    expect(line()).toHaveAttribute('aria-hidden', 'true');
    status.pending = false;
    rerender(link('after'));
    expect(line()).toBeNull();
  });
});
