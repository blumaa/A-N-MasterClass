import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ViewAsBanner } from './ViewAsBanner';

describe('ViewAsBanner', () => {
  it('says the platform admin is viewing as member, with the way back', () => {
    render(
      <ViewAsBanner mode="member">
        <button type="submit">Switch back</button>
      </ViewAsBanner>,
    );
    const banner = screen.getByRole('status');
    expect(banner).toHaveTextContent('Viewing as member');
    expect(screen.getByRole('button', { name: 'Switch back' })).toBeInTheDocument();
  });
});
