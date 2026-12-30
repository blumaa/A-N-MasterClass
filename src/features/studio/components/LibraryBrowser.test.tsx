import { fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Toasts } from '@/components/Toasts/Toasts';
import type { LibraryItem } from '../api/library';
import { LibraryBrowser } from './LibraryBrowser';
import { resource } from './testResource';

vi.mock('../actions', () => ({ editContentAction: vi.fn() }));
vi.mock('@/components/FileUpload/actions', () => ({ requestUploadAction: vi.fn() }));

const show = (ui: ReactNode) => render(ui, { wrapper: Toasts });
const item = (over: Partial<LibraryItem>): LibraryItem => ({ type: 'resources', id: 'r1', kind: 'text', title: 'Safety', resource: null, status: null, tags: [], uses: 0, shown: false, words: over.title ?? '', ...over });

let path = '/studio/library';
let address = '';
vi.mock('next/navigation', () => ({ usePathname: () => path, useSearchParams: () => new URLSearchParams(address) }));
beforeEach(() => {
  path = '/studio/library';
  address = '';
});

describe('LibraryBrowser', () => {
  it('says how often each item is used and links to it', () => {
    const items = [item({ uses: 0 }), item({ type: 'steps', kind: 'step', id: 's1', title: 'Intro', status: 'draft', uses: 1 }), item({ id: 'r2', title: 'Knots', uses: 3 })];
    show(<LibraryBrowser library={{ items, tags: [], memberSwitch: null }} />);
    expect(screen.getByText('Text · Not used')).toBeInTheDocument();
    expect(screen.getByText('Step · Used in 1 place')).toBeInTheDocument();
    expect(screen.getByText('Text · Used in 3 places')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Intro/ })).toHaveAttribute('href', '/studio/library/steps/s1');
  });

  it('starts with the search of the address, then filters while typing', () => {
    address = 'q=hip&type=text';
    const items = [item({ title: 'Hip knot' }), item({ id: 'r2', title: 'Knots', tags: ['floor'] })];
    show(<LibraryBrowser library={{ items, tags: ['floor'], memberSwitch: null }} />);
    expect(screen.getByLabelText('Search')).toHaveValue('hip');
    expect(screen.getByLabelText('Show')).toHaveValue('text');
    expect(screen.queryByRole('link', { name: /Knots/ })).toBeNull();
    fireEvent.change(screen.getByLabelText('Search'), { target: { value: 'knot' } });
    expect(screen.getAllByRole('link')).toHaveLength(2);
    fireEvent.change(screen.getByLabelText('Tag'), { target: { value: 'floor' } });
    expect(screen.getAllByRole('link')).toHaveLength(1);
    fireEvent.change(screen.getByLabelText('Search'), { target: { value: 'nope' } });
    expect(screen.getByText('Nothing matches')).toBeInTheDocument();
  });

  it('marks the item that is open beside the list', () => {
    path = '/studio/library/resources/r1';
    show(<LibraryBrowser library={{ items: [item({}), item({ id: 'r2', title: 'Knots' })], tags: [], memberSwitch: null }} />);
    expect(screen.getByRole('link', { current: 'page' })).toHaveTextContent('Safety');
  });

  it('empty library: no search, files can be dropped', () => {
    show(<LibraryBrowser library={{ items: [], tags: [], memberSwitch: null }} />);
    expect(screen.queryByRole('search')).toBeNull();
    expect(document.querySelector('input[type=file]')).not.toBeNull();
  });

  it('member library: owner and admins get the switch, shown items carry a badge', () => {
    const items = [item({ shown: true })];
    const { rerender } = show(<LibraryBrowser library={{ items, tags: [], memberSwitch: { on: true } }} />);
    expect(screen.getByText('In member library')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Turn off' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'See it as members do' })).toHaveAttribute('href', '/library');
    rerender(<LibraryBrowser library={{ items, tags: [], memberSwitch: null }} />);
    expect(screen.queryByRole('heading', { name: 'Member library' })).toBeNull();
  });

  it('plays audio from the list; an empty item says so', () => {
    const items = [
      item({ kind: 'audio', title: 'Talk', resource: resource({ kind: 'audio', filePath: 'sp/library/a.mp3' }) }),
      item({ id: 'r2', resource: resource() }),
    ];
    show(<LibraryBrowser library={{ items, tags: [], memberSwitch: null }} />);
    expect(document.querySelector('audio')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Play Talk' }));
    expect(document.querySelector('audio[controls]')).not.toBeNull();
    expect(screen.getByText('Empty')).toBeInTheDocument();
  });
});
