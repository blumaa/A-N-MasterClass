// Made-up content of the component stories. Dates are fixed: a story looks the same every day.
import type { ActionState, FormAction } from '@/components/ActionForm/ActionForm';
import type { ChangeLogEntry, NavItem, Product, Space } from '@/lib/data/types';
import type { CatalogItem } from '@/features/platform/api/catalog';

export const NOW = new Date('2030-01-15T12:00:00Z');
export const daysAgo = (n: number): Date => new Date(NOW.getTime() - n * 86_400_000);

/** Every button of a component story: answers "Saved", changes nothing. */
export const saved: FormAction = async (): Promise<ActionState> => ({ message: 'Saved', ok: true });

export const ROBIN = { id: 'robin', name: 'Robin' };
export const KIM = { id: 'kim', name: 'Kim' };
export const TEACHER = { id: 'teacher', name: 'Sam (teacher)' };
export const MEMBERS = [ROBIN, KIM, TEACHER];
export const NAV: NavItem[] = [
  { label: 'Programs', href: '/programs' },
  { label: 'Coaching', href: '/coaching' },
  { label: 'Community', href: '/community' },
];

/** No picture on file: components draw their placeholder. */
export const imageSrc = (path: string): string => path;

/** A real picture that needs no file: two flat hills. */
export const PICTURE = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"><rect width="1200" height="800" fill="#c9b8a0"/><circle cx="850" cy="260" r="110" fill="#f3e6d0"/><path d="M0 560 420 300 900 800H0z" fill="#7a5a44"/><path d="M380 800 860 440l340 260v100z" fill="#4a352a"/></svg>',
)}`;

export const product = (over: Partial<Product> = {}): Product => ({
  id: 'prod-1',
  spaceId: 'space-1',
  kind: 'program',
  slug: 'first-steps',
  title: 'First steps',
  subtitle: 'Four short lessons for complete beginners',
  status: 'published',
  position: 0,
  themeOverride: null,
  certificates: false,
  coverPath: null, onFrontPage: true,
  ...over,
});

export const catalogItem = (over: Partial<CatalogItem> = {}): CatalogItem => ({
  id: 'prod-1',
  kind: 'program',
  title: 'First steps',
  subtitle: 'Four short lessons for complete beginners',
  coverSrc: null,
  price: '€49.00',
  owned: false,
  buyHref: '/checkout/first-steps',
  pageHref: '/programs/first-steps',
  ...over,
});


export const space = (over: Partial<Space> = {}): Space => ({
  id: 'space-1',
  organizationId: 'org-1',
  slug: 'rope-evenings',
  name: 'Rope evenings',
  status: 'live',
  locale: 'en',
  isTest: false,
  libraryOn: false,
  frontPageText: null,
  ...over,
});

export const change = (over: Partial<ChangeLogEntry> = {}): ChangeLogEntry => ({
  id: 'change-1',
  organizationId: 'org-1',
  spaceId: 'org-1',
  actorId: 'teacher',
  actorName: 'Sam',
  byPlatform: false,
  action: 'changed',
  what: 'pages',
  label: 'About',
  changes: [],
  createdAt: daysAgo(1),
  ...over,
});
