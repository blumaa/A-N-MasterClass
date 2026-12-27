import preview from '#storybook/preview';
import { ClubCards } from '@/features/clubs/components/MemberClubs';
import { imageSrc, product } from './sample';

const meta = preview.meta({ title: 'Components/Content/Club cards', component: ClubCards, tags: ['autodocs'] });

export const Default = meta.story({ args: { 
    imageSrc,
    clubs: [
      { club: product({ kind: 'club', slug: 'book-club', title: 'Book club', subtitle: 'Every other Thursday' }), joined: true },
      { club: product({ id: 'club-2', kind: 'club', slug: 'film-club', title: 'Film club', subtitle: null }), joined: false },
    ],
   } });
