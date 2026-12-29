import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Face, Faces } from './Face';

describe('Face', () => {
  it('shows the photo of the person when the page knows one', () => {
    const { container } = render(
      <Faces photos={{ p1: '/robin.jpg' }}>
        <Face person={{ id: 'p1', name: 'Robin' }} />
      </Faces>,
    );
    expect(container.querySelector('img')).toHaveAttribute('src', '/robin.jpg');
  });

  it('initials without a photo or a provider', () => {
    const { container } = render(<Face person={{ id: 'p2', name: 'Sam' }} />);
    expect(container.querySelector('img')).toBeNull();
    expect(container).toHaveTextContent('S');
  });
});
