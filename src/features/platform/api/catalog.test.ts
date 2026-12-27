import { beforeEach, describe, expect, it } from 'vitest';
import { emptyDb } from '@/lib/data/fake/db';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import type { Offer, Product, ProductKind } from '@/lib/data/types';
import { availableHere, availableIn, discoverCatalog } from './catalog';

const NOW = new Date('2026-12-14T12:00:00Z');
const ORIGIN = 'https://masterclass.vercel.app';
const memberPath = (kind: string, slug: string) => `/${kind}/${slug}`;

let repo: FakeRepo;
let spaceId: string;
let organizationId: string;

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
  coverPath: null, onFrontPage: true,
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

const catalog = (profileId: string | null = null) => discoverCatalog(repo, { organizationId, platformOrigin: ORIGIN, profileId, now: NOW, memberPath, imageSrc: (p) => `img/${p}` });

beforeEach(async () => {
  repo = createFakeRepo(emptyDb());
  organizationId = await repo.createOrganization({ slug: 'folk', name: 'Folk' });
  const space = await repo.createSpace({ organizationId, slug: 'fiddle', name: 'Fiddle', isTest: false });
  spaceId = space.id;
  await repo.updateSpace(spaceId, { status: 'live' });
  await repo.addSpaceDomain({ host: 'fiddle.vercel.app', spaceId, isPrimary: true });
});

describe('discover catalog', () => {
  it('lists live spaces with an address only', async () => {
    const draft = await repo.createSpace({ organizationId, slug: 'draft', name: 'Draft', isTest: false });
    await repo.addSpaceDomain({ host: 'draft.vercel.app', spaceId: draft.id, isPrimary: true });
    const noAddress = await repo.createSpace({ organizationId, slug: 'banjo', name: 'Banjo', isTest: false });
    await repo.updateSpace(noAddress.id, { status: 'live' });

    expect((await catalog()).map((s) => [s.slug, s.name, s.address, s.siteHref, s.logoSrc])).toEqual([
      ['fiddle', 'Fiddle', 'https://fiddle.vercel.app', 'https://fiddle.vercel.app', null],
    ]);
  });

  it('never lists a space of another organization', async () => {
    const other = await repo.createOrganization({ slug: 'yoga', name: 'Yoga' });
    const space = await repo.createSpace({ organizationId: other, slug: 'flow', name: 'Flow', isTest: false });
    await repo.updateSpace(space.id, { status: 'live' });
    await repo.addSpaceDomain({ host: 'flow.vercel.app', spaceId: space.id, isPrimary: true });
    expect((await catalog()).map((s) => s.slug)).toEqual(['fiddle']);
  });

  it('each product buys through its cheapest published offer on the space checkout', async () => {
    repo.db.products.push(product('jam', 'program', { subtitle: 'Tunes', coverPath: 'jam.png', onFrontPage: true }));
    offer('jam-full', 9900, ['jam']);
    offer('jam-basic', 4900, ['jam']);
    offer('jam-draft', 100, ['jam'], { status: 'draft' });

    const [tab] = (await catalog())[0]?.tabs ?? [];
    expect(tab?.kind).toBe('program');
    expect(tab?.items).toEqual([
      {
        id: 'jam',
        kind: 'program',
        title: 'JAM',
        subtitle: 'Tunes',
        coverSrc: 'img/jam.png',
        price: '€49.00',
        owned: false,
        buyHref: 'https://fiddle.vercel.app/checkout/jam-basic',
        pageHref: 'https://fiddle.vercel.app/program/jam',
      },
    ]);
  });

  it('tabs in order Programs, Coaching; empty tabs, community left out (free, G29)', async () => {
    repo.db.products.push(
      product('chat', 'community'),
      product('lessons', 'coaching'),
      product('nooffer', 'program'),
      product('hidden', 'program', { status: 'draft' }),
    );
    offer('all', 1000, ['chat', 'lessons', 'hidden']);

    expect((await catalog())[0]?.tabs.map((t) => [t.kind, t.items.map((i) => i.id)])).toEqual([
      ['coaching', ['lessons']],
    ]);
  });

  it('same list for everyone; what the person holds is marked, only sellable things listed', async () => {
    repo.db.products.push(product('jam', 'program'), product('waltz', 'program'), product('gift', 'program'));
    offer('jam', 4900, ['jam']);
    offer('waltz', 4900, ['waltz']);
    grant('jam', 'p1');
    grant('gift', 'p1');

    const items = async (who: string | null) => (await catalog(who))[0]?.tabs[0]?.items.map((i) => [i.id, i.owned]);
    expect(await items('p1')).toEqual([['jam', true], ['waltz', false]]);
    expect(await items(null)).toEqual([['jam', false], ['waltz', false]]);
  });

  it('signed in: buy and visit keep the person signed in on the space (hand-off)', async () => {
    repo.db.products.push(product('waltz', 'program'));
    offer('waltz', 4900, ['waltz']);

    const [space] = await catalog('p1');
    expect(space?.siteHref).toBe('/open/fiddle?next=%2F');
    expect(space?.tabs[0]?.items.map((i) => [i.pageHref, i.buyHref])).toEqual([['/open/fiddle?next=%2Fprogram%2Fwaltz', '/open/fiddle?next=%2Fcheckout%2Fwaltz']]);
  });

  it('Clubs tab (G32): published clubs, free without an offer', async () => {
    repo.db.products.push(product('book', 'club'), product('soon', 'club', { status: 'draft' }));
    repo.db.clubMembers.push({ clubId: 'book', profileId: 'p1', joinedAt: NOW, emailReminders: true, emailMessages: true, byGrant: false });

    const [tab] = (await catalog('p1'))[0]?.tabs ?? [];
    expect(tab?.kind).toBe('club');
    expect(tab?.items.map((i) => [i.id, i.price, i.owned, i.buyHref])).toEqual([['book', 'Free', true, '/open/fiddle?next=%2Fclub%2Fbook']]);
  });

  it('a club in a published offer has its price; who left while still paying joins again (G44)', async () => {
    repo.db.products.push(product('book', 'club'));
    offer('book', 1000, ['book']);
    const club = async (who: string | null) => (await catalog(who))[0]?.tabs[0]?.items.map((i) => [i.price, i.owned, i.buyHref]);

    expect(await club('p1')).toEqual([['€10.00', false, '/open/fiddle?next=%2Fcheckout%2Fbook']]);
    grant('book', 'p1');
    expect(await club('p1')).toEqual([['Free', false, '/open/fiddle?next=%2Fclub%2Fbook']]);
    repo.db.clubMembers.push({ clubId: 'book', profileId: 'p1', joinedAt: NOW, emailReminders: true, emailMessages: true, byGrant: true });
    expect((await club('p1'))?.[0]?.[1]).toBe(true);
  });
});

describe('available here (one space)', () => {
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

    expect((await available('p1')).map((i) => [i.kind, i.id, i.price, i.buyHref, i.pageHref])).toEqual([
      ['program', 'waltz', '€49.00', '/checkout/waltz', '/program/waltz'],
      ['coaching', 'lessons', 'Free', '/checkout/lessons', '/coaching/lessons'],
      ['club', 'book', 'Free', '/club/book', '/club/book'],
    ]);
  });
});

describe('available in (Home, several spaces)', () => {
  it('what the person can still get in live spaces, named by space, opened through the hand-off', async () => {
    repo.db.products.push(product('jam', 'program'), product('waltz', 'program', { subtitle: 'Three beats' }));
    offer('jam', 4900, ['jam']);
    offer('waltz', 4900, ['waltz']);
    grant('jam', 'p1');
    const live = (await repo.spaces()).filter((s) => s.id === spaceId);
    const ctx = { profileId: 'p1', now: NOW, memberPath, imageSrc: (p: string) => p };

    expect((await availableIn(repo, live, ctx)).map((i) => [i.id, i.subtitle, i.pageHref])).toEqual([['waltz', 'Fiddle', '/open/fiddle?next=%2Fprogram%2Fwaltz']]);
    expect(await availableIn(repo, live.map((s) => ({ ...s, status: 'draft' as const })), ctx)).toEqual([]);
  });
});
