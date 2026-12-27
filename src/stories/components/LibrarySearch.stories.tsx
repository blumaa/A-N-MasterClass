import preview from '#storybook/preview';
import { LibrarySearch } from '@/components/LibrarySearch/LibrarySearch';

const meta = preview.meta({ title: 'Components/Forms/Library search', component: LibrarySearch, tags: ['autodocs'] });

export const Default = meta.story({ args: { 
    action: '/studio/library',
    label: 'Search the library',
    filter: { kind: null, query: '', tag: null },
    kinds: ['video', 'text'],
    kindLabels: { video: 'Video', text: 'Text' },
    tags: ['basics', 'safety'],
   } });
