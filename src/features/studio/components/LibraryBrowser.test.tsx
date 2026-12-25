import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { LibraryItem } from '../api/library';
import { LibraryBrowser } from './LibraryBrowser';

vi.mock('../actions', () => ({ editContentAction: vi.fn() }));

const filter = { kind: null, query: '', tag: null };
const item = (over: Partial<LibraryItem>): LibraryItem => ({ type: 'resources', id: 'r1', kind: 'text', title: 'Safety', status: null, tags: [], uses: 0, shown: false, ...over });

describe('LibraryBrowser', () => {
  it('says how often each item is used and links to it', () => {
    const items = [item({ uses: 0 }), item({ type: 'steps', kind: 'step', id: 's1', title: 'Intro', status: 'draft', uses: 1 }), item({ id: 'r2', title: 'Knots', uses: 3 })];
    render(<LibraryBrowser library={{ items, tags: [], empty: false, memberSwitch: null }} filter={filter} />);
    expect(screen.getByText('Not used')).toBeInTheDocument();
    expect(screen.getByText('Used in 1 place')).toBeInTheDocument();
    expect(screen.getByText('Used in 3 places')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Intro/ })).toHaveAttribute('href', '/studio/library/steps/s1');
  });

  it('keeps the search in the form', () => {
    render(<LibraryBrowser library={{ items: [], tags: ['floor'], empty: false, memberSwitch: null }} filter={{ kind: 'video', query: 'hip', tag: 'floor' }} />);
    expect(screen.getByLabelText('Search')).toHaveValue('hip');
    expect(screen.getByLabelText('Show')).toHaveValue('video');
    expect(screen.getByLabelText('Tag')).toHaveValue('floor');
    expect(screen.getByText('Nothing matches')).toBeInTheDocument();
  });

  it('empty library: only makes new', () => {
    render(<LibraryBrowser library={{ items: [], tags: [], empty: true, memberSwitch: null }} filter={filter} />);
    expect(screen.queryByRole('search')).toBeNull();
    expect(screen.getByRole('button', { name: 'Create' })).toBeInTheDocument();
  });

  it('member library: owner and admins get the switch, shown items carry a badge', () => {
    const items = [item({ shown: true })];
    const { rerender } = render(<LibraryBrowser library={{ items, tags: [], empty: false, memberSwitch: { on: true } }} filter={filter} />);
    expect(screen.getByText('In member library')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Turn off' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'See it as members do' })).toHaveAttribute('href', '/library');
    rerender(<LibraryBrowser library={{ items, tags: [], empty: false, memberSwitch: null }} filter={filter} />);
    expect(screen.queryByRole('heading', { name: 'Member library' })).toBeNull();
  });
});
