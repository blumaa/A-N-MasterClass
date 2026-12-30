// Studio browser paths (host-relative). SSOT for studio links.
import type { ContentType } from '@/lib/data/types';
import { studioHref } from '@/lib/routes';

export { studioHref };
export const studioProgramHref = (program: string): string => `/studio/programs/${program}`;
export const studioProgramSettingsHref = (program: string): string => `${studioProgramHref(program)}/settings`;
export const studioProgramColoursHref = (program: string): string => `${studioProgramHref(program)}/colours`;
/** Start of every step page of a program, open beside its outline. */
export const studioProgramStepsHref = (program: string): string => `${studioProgramHref(program)}/steps/`;
export const studioStepHref = (program: string, step: string): string => `${studioProgramStepsHref(program)}${step}`;
export const studioLibraryHref = '/studio/library';
/** Start of every item page, open beside the list. */
export const studioLibraryItemsHref = `${studioLibraryHref}/`;
/** One library item's own page. */
export const studioContentHref = (type: ContentType, id: string): string => `${studioLibraryItemsHref}${type}/${id}`;
/** A resource's uploaded file, for editors (route handler, redirects to a signed URL). */
export const studioResourceFileHref = (id: string): string => `${studioContentHref('resources', id)}/file`;
export const studioBrandingHref = '/studio/branding';
