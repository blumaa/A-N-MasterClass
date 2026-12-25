import { beforeEach, describe, expect, it } from 'vitest';
import { emptyDb } from '@/lib/data/fake/db';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import type { Offer, Product, ProductKind } from '@/lib/data/types';
import { availableHere, discoverCatalog } from './catalog';

const NOW = new Date('2026-12-14T12:00:00Z');
const ORIGIN = 'https://masterclass.vercel.app';
const memberPath = (kind: string, slug: string) => `/${kind}/${slug}`;

let repo: FakeRepo;
let spaceId: string;

const product = (id: string, kind: ProductKind, extra: Partial<Product> = {}): Product => ({
  id,
  spaceId,
  kind,
  slug: id,
  title: id.toUpperCase(),
  subtitle: null,
  status: 'published',
  position: 0,
  themeOverride: null,
  certificates: false,
  coverPath: null,
  ...extra,
});

const offer = (slug: string, priceCents: number, productIds: string[], extra: Partial<Offer> = {}): void => {
  const id = `offer-${slug}`;
  repo.db.offers.push({
    id,
    spaceId,
    slug,
    title: slug,
    description: null,
    priceCents,
    currency: 'EUR',
    status: 'published',
    kind: 'one_time',
    billingInterval: null,
    trialDays: null,
    installments: null,
    bumpOfferId: null,
    upsellOfferId: null,
    ...extra,
  });
  repo.db.offerProducts.push(...productIds.map((productId) => ({ offerId: id, productId, accessGroupId: null })));
};

const grant = (productId: string, profileId: string) =>
  repo.db.grants.push({
    id: `g-${productId}`,
    productId,
    profileId,
    source: 'manual',
    status: 'active',
    grantedAt: NOW,
    expiresAt: null,
    orderId: null,
    subscriptionId: null,
    accessGroupId: null,
  });

const catalog = (profileId: string | null = null) => discoverCatalog(repo, { platformOrigin: ORIGIN, profileId, now: NOW, memberPath, imageSrc: (p) => `img/${p}` });

beforeEach(async () => {
  repo = createFakeRepo(emptyDb());
  const space = await repo.createSpace({ slug: 'fiddle', name: 'Fiddle', isTest: false });
  spaceId = space.id;
  await repo.updateSpace(spaceId, { status: 'live' });
  await repo.addSpaceDomain({ host: 'fiddle.vercel.app', spaceId, isPrimary: true });
});

describe('discover catalog', () => {
  it('lists live spaces with an address only', async () => {
    const draft = await repo.createSpace({ slug: 'draft', name: 'Draft', isTest: false });
    await repo.addSpaceDomain({ host: 'draft.vercel.app', spaceId: draft.id, isPrimary: true });
    const noAddress = await repo.createSpace({ slug: 'banjo', name: 'Banjo', isTest: false });
    await repo.updateSpace(noAddress.id, { status: 'live' });

    expect((await catalog()).map((s) => [s.slug, s.name, s.address, s.siteHref, s.logoSrc])).toEqual([
      ['fiddle', 'Fiddle', 'https://fiddle.vercel.app', 'https://fiddle.vercel.app', null],
    ]);
  });

  it('each product buys through its cheapest published offer on the space checkout', async () => {
    repo.db.products.push(product('jam', 'program', { subtitle: 'Tunes', coverPath: 'jam.png' }));
    offer('jam-full', 9900, ['jam']);
    offer('jam-basic', 4900, ['jam']);
    offer('jam-draft', 100, ['jam'], { status: 'draft' });

    const [tab] = (await catalog())[0]?.tabs ?? [];
    expect(tab?.kind).toBe('program');
    expect(tab?.available).toEqual([
      {
        id: 'jam',
        kind: 'program',
        title: 'JAM',
        subtitle: 'Tunes',
        coverSrc: 'img/jam.png',
        price: '€49.00',
        href: 'https://fiddle.vercel.app/checkout/jam-basic',
        pageHref: 'https://fiddle.vercel.app/program/jam',
      },
    ]);
    expect(tab?.owned).toEqual([]);
  });

  it('tabs in order Programs, Coaching; empty tabs, community (free, G29) and other kinds left out', async () => {
    repo.db.products.push(
      product('chat', 'community'),
      product('lessons', 'coaching'),
      product('tabs', 'download'),
      product('nooffer', 'program'),
      product('hidden', 'program', { status: 'draft' }),
    );
    offer('all', 1000, ['chat', 'lessons', 'tabs', 'hidden']);

    expect((await catalog())[0]?.tabs.map((t) => [t.kind, t.available.map((i) => i.id)])).toEqual([
      ['coaching', ['lessons']],
    ]);
  });

  it('signed in: products the person holds are owned and open on the space signed in', async () => {
    repo.db.products.push(product('jam', 'program'), product('waltz', 'program'), product('gift', 'program'));
    offer('jam', 4900, ['jam']);
    offer('waltz', 4900, ['waltz']);
    grant('jam', 'p1');
    grant('gift', 'p1');

    const [tab] = (await catalog('p1'))[0]?.tabs ?? [];
    expect(tab?.owned.map((i) => [i.id, i.price, i.href])).toEqual([
      ['jam', null, '/open/fiddle?next=%2Fprogram%2Fjam'],
      ['gift', null, '/open/fiddle?next=%2Fprogram%2Fgift'],
    ]);
    expect(tab?.available.map((i) => i.id)).toEqual(['waltz']);
  });

  it('signed in: buy and visit keep the person signed in on the space (hand-off)', async () => {
    repo.db.products.push(product('waltz', 'program'));
    offer('waltz', 4900, ['waltz']);

    const [space] = await catalog('p1');
    expect(space?.siteHref).toBe('/open/fiddle?next=%2F');
    expect(space?.tabs[0]?.available.map((i) => i.href)).toEqual(['/open/fiddle?next=%2Fcheckout%2Fwaltz']);
  });

  it('Clubs tab (G32): published clubs, free without an offer; joined ones are owned', async () => {
    repo.db.products.push(product('book', 'club'), product('jamclub', 'club'), product('soon', 'club', { status: 'draft' }));
    repo.db.clubMembers.push({ clubId: 'book', profileId: 'p1', joinedAt: NOW });

    const [out] = (await catalog())[0]?.tabs ?? [];
    expect(out?.kind).toBe('club');
    expect(out?.owned).toEqual([]);
    expect(out?.available.map((i) => [i.id, i.price, i.href])).toEqual([
      ['book', 'Free', 'https://fiddle.vercel.app/club/book'],
      ['jamclub', 'Free', 'https://fiddle.vercel.app/club/jamclub'],
    ]);

    const [mine] = (await catalog('p1'))[0]?.tabs ?? [];
    expect(mine?.owned.map((i) => [i.id, i.price, i.href])).toEqual([['book', null, '/open/fiddle?next=%2Fclub%2Fbook']]);
    expect(mine?.available.map((i) => i.id)).toEqual(['jamclub']);
  });

  it('signed out: nothing is owned', async () => {
    repo.db.products.push(product('jam', 'program'));
    offer('jam', 0, ['jam']);
    grant('jam', 'p1');

    const [tab] = (await catalog())[0]?.tabs ?? [];
    expect(tab?.owned).toEqual([]);
    expect(tab?.available.map((i) => i.price)).toEqual(['Free']);
  });
});

describe('available here (Library of one space)', () => {
  const available = async (profileId: string) => {
    const space = (await repo.spaces()).find((s) => s.id === spaceId);
    if (!space) throw new Error('no space');
    return availableHere(repo, space, { profileId, now: NOW, memberPath, imageSrc: (p) => `img/${p}` });
  };

  it('programs, coaching and clubs the person does not hold, with links on this site', async () => {
    repo.db.products.push(product('jam', 'program'), product('waltz', 'program'), product('lessons', 'coaching'), product('book', 'club'), product('nooffer', 'program'));
    offer('jam', 4900, ['jam']);
    offer('waltz', 4900, ['waltz']);
    offer('lessons', 0, ['lessons']);
    grant('jam', 'p1');

    expect((await available('p1')).map((i) => [i.kind, i.id, i.price, i.href, i.pageHref])).toEqual([
      ['program', 'waltz', '€49.00', '/checkout/waltz', '/program/waltz'],
      ['coaching', 'lessons', 'Free', '/checkout/lessons', '/coaching/lessons'],
      ['club', 'book', 'Free', '/club/book', '/club/book'],
    ]);
  });
});
