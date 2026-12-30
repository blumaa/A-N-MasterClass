import { render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { TabStrip } from './TabStrip';

const tabs = [
  { label: 'Reports', href: '/r' },
  { label: 'Log', href: '/r?tab=log' },
];

afterEach(() => vi.restoreAllMocks());

it('scrolls the row, so the current tab is in view', () => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    return (this.tagName === 'NAV' ? { left: 0, right: 300 } : { left: 400, right: 450 }) as DOMRect;
  });
  render(<TabStrip label="Review feed" tabs={tabs} current="/r?tab=log" look="filled" />);
  expect(screen.getByRole('navigation', { name: 'Review feed' }).scrollLeft).toBe(150);
});
