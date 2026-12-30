import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Toasts } from '@/components/Toasts/Toasts';
import type { Library } from '../api/library';
import { LibraryBrowser } from './LibraryBrowser';
import { libraryItem as item, resource } from './testResource';

vi.mock('../actions', () => ({ editContentAction: vi.fn() }));
vi.mock('@/components/FileUpload/actions', () => ({ requestUploadAction: vi.fn() }));

const show = (library: Partial<Library>) => {
  const page = (over: Partial<Library>) => {
    const all: Library = { items: [], tags: [], memberSwitch: null, ...over };
    return <LibraryBrowser library={all} />;
  };
  const { rerender } = render(page(library), { wrapper: Toasts });
  return (next: Partial<Library>) => rerender(page(next));
};
const section = (name: RegExp) => screen.getByRole('radio', { name });

let path = '/studio/library';
let address = '';
vi.mock('next/navigation', () => ({ usePathname: () => path, useSearchParams: () => new URLSearchParams(address) }));
beforeEach(() => {
  path = '/studio/library';
  address = '';
});

Element.prototype.scrollIntoView = vi.fn();

describe('LibraryBrowser', () => {
  it('says how often each item is used and links to it', () => {
    const items = [item({ uses: 0 }), item({ type: 'steps', kind: 'step', id: 's1', title: 'Intro', status: 'draft', uses: 1 }), item({ id: 'r2', title: 'Knots', uses: 3 })];
    show({ items, tags: [], memberSwitch: null });
    expect(screen.getByText('Text · Not used')).toBeInTheDocument();
    expect(screen.getByText('Text · Used in 3 places')).toBeInTheDocument();
    fireEvent.click(section(/^Steps/));
    expect(screen.getByText('Used in 1 place')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Intro/ })).toHaveAttribute('href', '/studio/library/steps/s1');
  });

  it('starts with the search of the address, then filters while typing', () => {
    address = 'q=hip&type=text';
    const items = [item({ title: 'Hip knot' }), item({ id: 'r2', title: 'Knots', tags: ['floor'] })];
    show({ items, tags: ['floor'], memberSwitch: null });
    expect(screen.getByLabelText('Search')).toHaveValue('hip');
    expect(screen.getByLabelText('Type')).toHaveValue('text');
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
    show({ items: [item({}), item({ id: 'r2', title: 'Knots' })], tags: [], memberSwitch: null });
    expect(screen.getByRole('link', { current: 'page' })).toHaveTextContent('Safety');
  });

  const three = [item({}), item({ type: 'steps', kind: 'step', id: 's1', title: 'Intro' }), item({ type: 'lessons', kind: 'lesson', id: 'l1', title: 'Intro week' })];

  it('shows files, steps or lessons, one at a time, each with its own New button', () => {
    show({ items: three, tags: ['floor'] });
    expect(section(/^Files 1/)).toBeChecked();
    for (const name of ['Text', 'Video', 'Link']) expect(screen.getByRole('button', { name })).toBeVisible();
    expect(screen.queryByRole('link', { name: /Intro/ })).toBeNull();
    fireEvent.click(section(/^Steps 1/));
    expect(screen.getAllByRole('link')).toHaveLength(1);
    expect(screen.queryByLabelText('Type')).toBeNull();
    expect(screen.queryByLabelText('Tag')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Link' })).toBeNull();
    expect(screen.getByRole('button', { name: 'New step' })).toBeInTheDocument();
    fireEvent.click(section(/^Lessons 1/));
    expect(screen.getByRole('button', { name: 'New lesson' })).toBeInTheDocument();
  });

  it('search counts matches everywhere and says where they are', () => {
    show({ items: three });
    fireEvent.change(screen.getByLabelText('Search'), { target: { value: 'intro' } });
    expect(section(/^Files 0/)).toBeChecked();
    expect(screen.getByText('Look in Steps and Lessons.')).toBeInTheDocument();
    fireEvent.click(section(/^Steps 1/));
    expect(screen.getByLabelText('Search')).toHaveValue('intro');
  });

  it('opening a step from a file moves the list to steps and empties a search that hides it', () => {
    path = '/studio/library/resources/r1';
    const rerender = show({ items: three });
    fireEvent.change(screen.getByLabelText('Search'), { target: { value: 'safety' } });
    path = '/studio/library/steps/s1';
    rerender({ items: three });
    expect(section(/^Steps/)).toBeChecked();
    expect(screen.getByLabelText('Search')).toHaveValue('');
    expect(screen.getByRole('link', { current: 'page' })).toHaveTextContent('Intro');
  });

  it('keeps the upload box in the page while steps show: running uploads go on', () => {
    show({ items: three });
    const box = document.querySelector('input[type=file]');
    fireEvent.click(section(/^Steps/));
    expect(document.querySelector('input[type=file]')).toBe(box);
    expect(box).not.toBeVisible();
  });

  it('says so when there is no lesson yet', () => {
    show({ items: [item({})] });
    fireEvent.click(section(/^Lessons/));
    expect(screen.getByText('No lessons yet')).toBeInTheDocument();
  });

  it('empty library: no search, files can be dropped', () => {
    show({ items: [], tags: [], memberSwitch: null });
    expect(screen.queryByRole('search')).toBeNull();
    expect(document.querySelector('input[type=file]')).not.toBeNull();
  });

  it('member library: owner and admins get the switch, shown items carry a badge', () => {
    const items = [item({ shown: true })];
    const rerender = show({ items, tags: [], memberSwitch: { on: true } });
    expect(screen.getByText('In member library')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Turn off' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'See it as members do' })).toHaveAttribute('href', '/library');
    rerender({ items, tags: [], memberSwitch: null });
    expect(screen.queryByRole('heading', { name: 'Member library' })).toBeNull();
  });

  it('plays audio from the list; an empty item says so', () => {
    const items = [
      item({ kind: 'audio', title: 'Talk', resource: resource({ kind: 'audio', filePath: 'sp/library/a.mp3' }) }),
      item({ id: 'r2', resource: resource() }),
    ];
    show({ items, tags: [], memberSwitch: null });
    expect(document.querySelector('audio')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Play Talk' }));
    expect(document.querySelector('audio[controls]')).not.toBeNull();
    expect(screen.getByText('Empty')).toBeInTheDocument();
  });
});
