import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ContentActions } from './ContentActions';

vi.mock('../actions', () => ({ editContentAction: vi.fn() }));

describe('ContentActions', () => {
  it('while in use: links the places, delete is off with a note', () => {
    render(<ContentActions type="resources" id="r1" title="Safety" places={[{ kind: 'Step', title: 'Intro', href: '/studio/library/steps/s1' }]} />);
    expect(screen.getByRole('link', { name: 'Intro' })).toHaveAttribute('href', '/studio/library/steps/s1');
    const button = screen.getByRole('button', { name: 'Delete for good' });
    expect(button).toBeDisabled();
    expect(button).toHaveAccessibleDescription(/It is being used/);
    expect(screen.getByRole('button', { name: 'Make a copy' })).toBeEnabled();
  });

  it('unused: can be deleted', () => {
    render(<ContentActions type="steps" id="s1" title="Intro" places={[]} />);
    expect(screen.getByRole('button', { name: 'Delete for good' })).toBeEnabled();
    expect(screen.getByText('Not used anywhere yet.')).toBeInTheDocument();
  });
});
