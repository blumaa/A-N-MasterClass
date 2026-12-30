'use client';
// Section and search of the Content library list. The list sits in the layout, so both stay while items open.
import { usePathname, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import type { ContentType } from '@/lib/data/types';
import type { LibraryItem } from './api/library';
import type { LibraryFilter } from './filterLibrary';
import { startView, viewAt } from './libraryView';

export function useLibraryView(items: LibraryItem[]) {
  const path = usePathname();
  const query = useSearchParams();
  const [last, setView] = useState(() => startView(path, Object.fromEntries(query)));
  // State from the previous address: corrected before anything shows (react.dev, "Storing information from previous renders").
  const view = viewAt(last, path, items);
  if (view !== last) setView(view);
  const setSection = (section: ContentType) => setView((v) => ({ ...v, section }));
  const setFilter = (filter: LibraryFilter) => setView((v) => ({ ...v, filter }));
  return { view, setSection, setFilter };
}
