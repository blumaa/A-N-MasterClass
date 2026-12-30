import { describe, expect, it } from 'vitest';
import { libraryItem as item } from './components/testResource';
import { NO_FILTER } from './filterLibrary';
import { startView, viewAt } from './libraryView';

const items = [item({ id: 'r1', title: 'Safety' }), item({ type: 'steps', kind: 'step', id: 's1', title: 'Intro' })];
const LIST = '/studio/library';

describe('startView', () => {
  it('starts with files and the search of the address', () => {
    expect(startView(LIST, { q: 'knot', type: 'text' })).toMatchObject({ section: 'resources', filter: { query: 'knot', kind: 'text' } });
  });

  it('starts with the section of the open item', () => {
    expect(startView(`${LIST}/lessons/l1`, {}).section).toBe('lessons');
  });
});

describe('viewAt', () => {
  const start = startView(`${LIST}/resources/r1`, {});

  it('moves to the section of the item that opened', () => {
    expect(viewAt(start, `${LIST}/steps/s1`, items)).toMatchObject({ section: 'steps', resets: 0 });
  });

  it('keeps section and search on the list page itself and for items the search shows', () => {
    const view = { ...start, section: 'steps' as const, filter: { ...NO_FILTER, query: 'intro' } };
    expect(viewAt(view, LIST, items)).toEqual({ ...view, path: LIST });
    expect(viewAt(view, `${LIST}/steps/s1`, items).filter.query).toBe('intro');
  });

  it('empties a search that would hide the open item', () => {
    const view = { ...start, filter: { ...NO_FILTER, query: 'safety' } };
    expect(viewAt(view, `${LIST}/steps/s1`, items)).toMatchObject({ section: 'steps', filter: NO_FILTER, resets: 1 });
  });

  it('same address: same view, so a picked section stays while an item is open', () => {
    const view = { ...start, section: 'lessons' as const };
    expect(viewAt(view, view.path, items)).toBe(view);
  });
});
