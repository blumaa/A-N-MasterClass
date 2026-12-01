import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ClaimLinkResult } from './ClaimLink';

describe('ClaimLinkResult', () => {
  it('shows an error, a note, or the sign-in link', () => {
    const { rerender } = render(<ClaimLinkResult state={null} />);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
    rerender(<ClaimLinkResult state={{ message: 'Enter their email.' }} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Enter their email.');
    rerender(<ClaimLinkResult state={{ ok: true, message: 'Added.', claimUrl: 'https://x.test/claim/t' }} />);
    expect(screen.getByRole('status')).toHaveTextContent('Added.');
    expect(screen.getByLabelText('Sign-in link')).toHaveValue('https://x.test/claim/t');
  });
});
