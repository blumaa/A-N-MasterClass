// Site browser paths (host-relative). SSOT for public page links and Studio site links.
import type { Page } from '@/lib/data/types';

export const blogHref = '/blog';
/** The blog itself or a post. */
export const isBlogHref = (href: string): boolean => href === blogHref || href.startsWith(`${blogHref}/`);
export const pageHref = (page: Pick<Page, 'kind' | 'slug' | 'isHome'>): string =>
  page.kind === 'post' ? `${blogHref}/${page.slug}` : page.isHome ? '/' : `/${page.slug}`;

export const studioSiteHref = '/studio/site';
export const studioNavHref = '/studio/site/navigation';
/** Start of every page editor address. */
export const studioPagesHref = '/studio/site/pages/';
export const studioPageHref = (pageId: string): string => `${studioPagesHref}${pageId}`;
export const studioPreviewHref = (pageId: string): string => `${studioPageHref(pageId)}/preview`;
