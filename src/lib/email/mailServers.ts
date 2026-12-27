// Mail servers people pick from, and what is special about Google's.
export const GOOGLE_HOST = 'smtp.gmail.com';

/** Google shows app passwords in groups of four; the spaces are not part of it. */
export const cleanPassword = (host: string, password: string): string => (host === GOOGLE_HOST ? password.replace(/\s/g, '') : password);
