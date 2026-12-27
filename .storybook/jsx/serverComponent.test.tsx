import { render, screen } from '@testing-library/react';
import { act, createElement, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { renderable } from './serverComponent';

describe('renderable', () => {
  it('leaves an ordinary component alone', () => {
    const Plain = () => null;
    expect(renderable(Plain)).toBe(Plain);
    expect(renderable('div')).toBe('div');
  });

  it('renders async components inside ordinary ones, each run once', async () => {
    const inner = vi.fn();
    const Inner = renderable((async () => (inner(), 'inside')) as never);
    const Middle = ({ children }: { children?: ReactNode }) => createElement('p', null, createElement(Inner), children);
    const Outer = renderable((async () => createElement(Middle, null, ' outside')) as never);
    await act(async () => void render(createElement(Outer)));
    expect(await screen.findByText('inside outside')).toBeDefined();
    expect(inner).toHaveBeenCalledTimes(1);
  });
});
