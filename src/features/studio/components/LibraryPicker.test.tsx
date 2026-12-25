import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LibraryPicker } from './LibraryPicker';

vi.mock('../actions', () => ({ editContentAction: vi.fn() }));

const items = [
  { id: 'a', title: 'Safety rules', note: 'Text · floor' },
  { id: 'b', title: 'Welcome video', note: 'Video' },
];
const show = (list = items) =>
  render(<LibraryPicker label="Pick from your library" items={list} fields={{ op: 'addResource', stepId: 's1' }} idName="resourceId" />);
const adds = () => screen.queryAllByRole('button', { name: /^Add /, hidden: true }).map((b) => b.getAttribute('aria-label'));
const type = (value: string) => fireEvent.change(screen.getByLabelText('Search your library'), { target: { value } });

describe('LibraryPicker', () => {
  it('narrows by name and note, any order', () => {
    show();
    expect(adds()).toEqual(['Add Safety rules', 'Add Welcome video']);
    type('floor safety');
    expect(adds()).toEqual(['Add Safety rules']);
    type('nothing');
    expect(adds()).toEqual([]);
    expect(screen.getByText('No match.')).toBeInTheDocument();
  });

  it('posts the picked id with the command fields', () => {
    show();
    const form = screen.getByRole('button', { name: 'Add Welcome video', hidden: true }).closest('form')!;
    expect(Object.fromEntries(new FormData(form))).toEqual({ op: 'addResource', stepId: 's1', resourceId: 'b' });
  });

  it('shows 20 at a time', () => {
    show(Array.from({ length: 25 }, (_, i) => ({ id: String(i), title: `Item ${i}`, note: '' })));
    expect(adds()).toHaveLength(20);
    expect(screen.getByText('Showing 20 of 25. Type to narrow.')).toBeInTheDocument();
  });
});
