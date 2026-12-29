'use client';
// Strip under the header with the area the page is in. Client: follows the address across layout reuse.
import { usePathname } from 'next/navigation';
import { Trail } from '@/components/Trail/Trail';
import type { NavItem } from '@/lib/data/types';
import { placeOf } from './places';

/** `links`: the site's own menu and footer entries (name pages like /about). */
export function PlaceTrail({ site, links }: { site: string; links: readonly NavItem[] }) {
  const pathname = usePathname();
  const place = placeOf(pathname, links);
  return place ? <Trail site={site} area={place.label} areaHref={place.href === pathname ? null : place.href} /> : null;
}
