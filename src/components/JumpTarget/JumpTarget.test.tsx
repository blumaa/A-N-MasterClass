import { render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { JumpTarget } from './JumpTarget';

const jump = vi.fn();
beforeEach(() => {
  Element.prototype.scrollIntoView = jump;
});
afterEach(() => {
  jump.mockClear();
  window.location.hash = '';
});

it('scrolls to itself when the address asks for it', () => {
  window.location.hash = '#offers';
  render(<JumpTarget id="offers">List</JumpTarget>);
  expect(jump).toHaveBeenCalledOnce();
});

it('stays put otherwise', () => {
  window.location.hash = '#other';
  render(<JumpTarget id="offers">List</JumpTarget>);
  expect(jump).not.toHaveBeenCalled();
});
