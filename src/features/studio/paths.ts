// Studio browser paths (host-relative). SSOT for studio links.
import { studioHref } from '@/lib/routes';

export { studioHref };
export const studioProgramHref = (program: string): string => `/studio/programs/${program}`;
export const studioStepHref = (program: string, step: string): string => `/studio/programs/${program}/steps/${step}`;
export const studioBrandingHref = '/studio/branding';
