import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CopyLink } from './CopyLink';

describe('CopyLink', () => {
  it('shows the link read-only and copies it', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    render(<CopyLink url="https://x.test/claim/abc" />);
    expect(screen.getByLabelText('Sign-in link')).toHaveValue('https://x.test/claim/abc');
    fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    expect(writeText).toHaveBeenCalledWith('https://x.test/claim/abc');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Copied' })).toBeInTheDocument());
  });
});
