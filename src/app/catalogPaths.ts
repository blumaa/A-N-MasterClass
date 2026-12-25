// Member page per catalog kind. Pages compose features, so the map lives here (Discover, Library, program page).
import { clubHref } from '@/features/clubs/paths';
import { coachingHref } from '@/features/coaching/paths';
import type { CatalogKind } from '@/features/platform/api/catalog';
import { programHref } from '@/features/programs/paths';

const MEMBER_PATHS: Record<CatalogKind, (slug: string) => string> = { program: programHref, coaching: coachingHref, club: clubHref };

export const memberPath = (kind: CatalogKind, slug: string): string => MEMBER_PATHS[kind](slug);
