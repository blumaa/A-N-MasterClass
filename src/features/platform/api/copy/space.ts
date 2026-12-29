// The client's copy: one space. Content as pages, sales and people as tables.
import { toCsv } from '@/lib/csv/csv';
import type { Repo } from '@/lib/data/repo';
import type { Offer, Page, Product, Space } from '@/lib/data/types';
import { SECTION_SPECS } from '@/lib/site/sections';
import { slugify } from '@/lib/text/slugify';
import type { ZipEntry } from '@/lib/zip/zipStream';
import { inBatches } from './inBatches';
import { lessonsHtml, resourceHtml } from './lessons';
import { htmlPage, quiet, tag } from './page';
import { uniqueNames, type Shelf } from './shelf';

const money = (cents: number): string => (cents / 100).toFixed(2);
const when = (d: Date | null): string => d?.toISOString() ?? '';
const yes = (v: boolean): string => (v ? 'yes' : 'no');

/** A table without rows is left out. */
function* table(path: string, header: readonly string[], rows: readonly (readonly string[])[]): Generator<ZipEntry> {
  if (rows.length > 0) yield { path, body: toCsv(header, rows) };
}

const pageImages = (page: Page): string[] =>
  [...page.draft, ...(page.published ?? [])].flatMap((section) => {
    const { fields, item } = SECTION_SPECS[section.kind];
    const images = (specs: typeof fields, values: Record<string, string>) => specs.filter((f) => f.type === 'image').map((f) => values[f.name] ?? '');
    return [...images(fields, section.fields), ...section.items.flatMap((values) => images(item?.fields ?? [], values))].filter(Boolean);
  });

export type SpaceCopy = { repo: Repo; space: Space; shelf: Shelf; emails: ReadonlyMap<string, string> };

async function* content({ repo, space, shelf }: SpaceCopy, folder: string, products: readonly Product[]): AsyncGenerator<ZipEntry> {
  const [resources, lessons] = await Promise.all([repo.resources(space.id), repo.spaceLessons(space.id)]);
  if (resources.length > 0) {
    const items = resources.map((r) => `<article>${tag('h2', r.title)}${r.tags.length > 0 ? quiet(r.tags.join(', ')) : ''}${resourceHtml(r, shelf, folder)}</article>`);
    yield { path: `${folder}/library.html`, body: htmlPage(`${space.name}: library`, items.join('')) };
  }
  const unique = uniqueNames();
  const placed = new Set<string>();
  for (const program of products.filter((p) => p.kind === 'program')) {
    const own = (await repo.programLessons(program.id)).map((l) => l.lesson);
    own.forEach((l) => placed.add(l.id));
    const body = tag('p', program.subtitle) + (await lessonsHtml(repo, own, shelf, folder));
    yield { path: `${folder}/${unique(`program-${slugify(program.slug) || 'untitled'}.html`)}`, body: htmlPage(program.title, body) };
  }
  const loose = lessons.filter((l) => !placed.has(l.id));
  if (loose.length > 0) yield { path: `${folder}/lessons-in-no-program.html`, body: htmlPage('Lessons in no program', await lessonsHtml(repo, loose, shelf, folder)) };
}

async function* site({ repo, space, shelf }: SpaceCopy, folder: string, products: readonly Product[]): AsyncGenerator<ZipEntry> {
  const [pages, branding] = await Promise.all([repo.pages(space.id), repo.branding(space.id)]);
  if (branding?.logoPath) shelf.put(folder, 'site', branding.logoPath, 'logo');
  if (branding?.faviconPath) shelf.put(folder, 'site', branding.faviconPath, 'icon');
  for (const p of products) if (p.coverPath) shelf.put(folder, 'site', p.coverPath, `cover-${p.title}`);
  if (pages.length === 0) return;
  const images: Record<string, string> = {};
  for (const page of pages) for (const path of pageImages(page)) images[path] = shelf.put(folder, 'site', path, `page-${page.title}`);
  const words = pages.map(({ kind, slug, title, seoTitle, seoDescription, draft, published }) => ({ kind, slug, title, seoTitle, seoDescription, draft, published }));
  yield { path: `${folder}/site-pages.json`, body: JSON.stringify({ pages: words, images }, null, 2) };
}

async function* sales({ repo, space, emails }: SpaceCopy, folder: string, products: readonly Product[], offers: readonly Offer[]): AsyncGenerator<ZipEntry> {
  const [orders, subscriptions, contacts, sessions] = await Promise.all([
    repo.orders(space.id),
    repo.subscriptions(space.id),
    repo.contacts(space.id),
    repo.coachingSessions({ spaceId: space.id }),
  ]);
  const offer = new Map(offers.map((o) => [o.id, o.title]));
  const product = new Map(products.map((p) => [p.id, p.title]));
  const emailOf = (id: string | null) => (id && emails.get(id)) || '';

  yield* table(`${folder}/products.csv`, ['kind', 'title', 'subtitle', 'status'], products.map((p) => [p.kind, p.title, p.subtitle ?? '', p.status]));
  yield* table(
    `${folder}/offers.csv`,
    ['title', 'description', 'price', 'currency', 'kind', 'every', 'payments', 'status'],
    offers.map((o) => [o.title, o.description ?? '', money(o.priceCents), o.currency, o.kind, o.billingInterval ?? '', o.installments?.toString() ?? '', o.status]),
  );
  yield* table(
    `${folder}/sales.csv`,
    ['date', 'email', 'offer', 'extra_offer', 'status', 'amount', 'discount', 'currency', 'payment_id', 'real_money'],
    orders.map((o) => [
      when(o.paidAt ?? o.createdAt),
      o.email,
      offer.get(o.offerId) ?? '',
      offer.get(o.bumpOfferId ?? '') ?? '',
      o.status,
      money(o.amountCents),
      money(o.discountCents),
      o.currency,
      o.captureId ?? '',
      yes(o.livemode),
    ]),
  );
  yield* table(
    `${folder}/subscriptions.csv`,
    ['started', 'email', 'offer', 'kind', 'status', 'amount', 'currency', 'every', 'payments_made', 'paid_until', 'ended', 'paypal_id', 'real_money'],
    subscriptions.map((s) => [
      when(s.createdAt),
      s.email,
      offer.get(s.offerId) ?? '',
      s.kind,
      s.status,
      money(s.amountCents),
      s.currency,
      s.billingInterval,
      String(s.paymentsMade),
      when(s.currentPeriodEnd),
      when(s.endedAt),
      s.providerSubscriptionId,
      yes(s.livemode),
    ]),
  );
  const payments = await inBatches(subscriptions, async (s) => (await repo.subscriptionPayments(s.id)).map((p) => ({ ...p, email: s.email })));
  yield* table(
    `${folder}/subscription-payments.csv`,
    ['date', 'email', 'amount', 'currency', 'status', 'payment_id', 'real_money'],
    payments.flat().map((p) => [when(p.paidAt), p.email, money(p.amountCents), p.currency, p.status, p.saleId, yes(p.livemode)]),
  );
  yield* table(
    `${folder}/contacts.csv`,
    ['email', 'wants_news', 'said_yes_on', 'said_yes_where', 'added'],
    contacts.map((c) => [c.email, yes(c.marketingConsent), when(c.consentAt), c.consentSource ?? '', when(c.createdAt)]),
  );
  const grants = await inBatches(products, async (p) => (await repo.grantsForProduct(p.id)).map((g) => ({ ...g, title: p.title })));
  yield* table(
    `${folder}/access.csv`,
    ['email', 'product', 'how', 'status', 'since', 'until'],
    grants.flat().map((g) => [emailOf(g.profileId), g.title, g.source, g.status, when(g.grantedAt), when(g.expiresAt)]),
  );
  yield* table(
    `${folder}/coaching-sessions.csv`,
    ['starts', 'ends', 'program', 'title', 'client', 'status'],
    sessions.map((s) => [when(s.startsAt), when(s.endsAt), product.get(s.productId) ?? '', s.title, emailOf(s.clientId), s.status]),
  );
}

export async function* spaceEntries(copy: SpaceCopy): AsyncGenerator<ZipEntry> {
  const folder = `spaces/${copy.space.slug}`;
  const [products, offers] = await Promise.all([copy.repo.products(copy.space.id), copy.repo.offers(copy.space.id)]);
  yield* content(copy, folder, products);
  yield* site(copy, folder, products);
  yield* sales(copy, folder, products, offers);
}
