// Home (G35), list view: next dates, then programs, coaching, clubs, private groups and spaces of every
// space, last what they could still join there. Links are hand-offs: each opens on its own space, signed in there.
import type { ReactNode } from 'react';
import { ProductCard, ProductCardGrid } from '@/components/ProductCard/ProductCard';
import { AppLink, ButtonLink, LinkRow } from '@/components/ui/links';
import { Badge, EmptyState, Heading, ListGroup, Stack, Text } from '@/components/ui/mds';
import { platformDiscoverHref, platformHomeCalendarHref, platformOpenHref } from '@/lib/platformPaths';
import { zonedText } from '@/lib/time/zonedText';
import type { CatalogItem } from '../api/catalog';
import type { MyKind, MyProduct, MyThings } from '../api/myThings';
import { CatalogCards } from './CatalogCards';

/** Meeting of a joined club or a coaching session. `of`: the club or coaching. going null = no RSVP. */
export type HomeDate = {
  key: string;
  kind: 'club' | 'coaching';
  title: string;
  of: string;
  space: string;
  startsAt: Date;
  endsAt: Date;
  timeZone: string;
  going: boolean | null;
  href: string;
};

/** Private community group. of: the space or club it belongs to. */
export type HomeGroup = { id: string; title: string; of: string; href: string };

/** Rows before the list points at the calendar. */
export const NEXT_DATES = 8;

/** Programs come as ready cards (progress lives in the programs feature). */
type HomeKind = Exclude<MyKind, 'program'>;

const KIND: Record<HomeDate['kind'], string> = { club: 'Club', coaching: 'Coaching' };
const SECTIONS: readonly { kind: HomeKind; title: string }[] = [
  { kind: 'coaching', title: 'My coaching' },
  { kind: 'club', title: 'My clubs' },
];

type Props = {
  things: MyThings;
  dates: HomeDate[];
  viewerZone: string | null;
  /** Cards of the held programs with progress; null = none. */
  programs: ReactNode;
  groups: HomeGroup[];
  /** Not bought or joined yet, in the person's spaces. */
  more: CatalogItem[];
  communityHref: string;
  /** Member page of a product on its space. */
  memberPath: Record<HomeKind, (slug: string) => string>;
  imageSrc: (path: string) => string;
};

export function Home({ things, dates, viewerZone, programs, groups, more, communityHref, memberPath, imageSrc }: Props) {
  if (things.spaces.length === 0 && groups.length === 0) {
    return (
      <EmptyState
        title="Nothing here yet"
        description="Programs, clubs and coaching you join show up here. Find one on Discover, or say hello in the community."
        action={
          <Stack gap="base">
            <ButtonLink href={platformDiscoverHref}>Go to Discover</ButtonLink>
            <AppLink href={communityHref}>Open the community</AppLink>
          </Stack>
        }
      />
    );
  }
  return (
    <Stack gap="section">
      <Section title="Coming up">
        {dates.length === 0 ? (
          <Text tone="muted">No dates coming up.</Text>
        ) : (
          <ListGroup aria-label="Coming up">
            {dates.slice(0, NEXT_DATES).map((d) => (
              <LinkRow key={d.key} href={d.href} title={d.title} description={rowText(d, viewerZone)} trailing={<Badge tone="neutral">{KIND[d.kind]}</Badge>} />
            ))}
          </ListGroup>
        )}
        {dates.length > NEXT_DATES ? <AppLink href={platformHomeCalendarHref}>See all in the calendar</AppLink> : null}
      </Section>
      {programs ? (
        <Section title="My programs">
          <ProductCardGrid label="My programs">{programs}</ProductCardGrid>
        </Section>
      ) : null}
      {SECTIONS.map(({ kind, title }) => {
        const items = things.products[kind];
        return items.length === 0 ? null : (
          <Section key={kind} title={title}>
            <ProductCardGrid label={title}>
              {items.map((item) => (
                <ThingCard key={item.product.id} item={item} path={memberPath[kind](item.product.slug)} imageSrc={imageSrc} />
              ))}
            </ProductCardGrid>
          </Section>
        );
      })}
      {groups.length > 0 ? (
        <Section title="My groups">
          <ListGroup aria-label="My groups">
            {groups.map((g) => (
              <LinkRow key={g.id} href={g.href} title={g.title} description={g.of} />
            ))}
          </ListGroup>
        </Section>
      ) : null}
      <Section title="My spaces">
        <ListGroup aria-label="My spaces">
          {things.spaces.map(({ space, address }) => (
            <LinkRow key={space.id} href={platformOpenHref(space.slug, '/')} title={space.name} description={new URL(address).host} />
          ))}
        </ListGroup>
      </Section>
      {more.length > 0 ? (
        <Section title="More from your spaces">
          <CatalogCards mixed label="More from your spaces" items={more} />
        </Section>
      ) : null}
    </Stack>
  );
}

function rowText(d: HomeDate, viewerZone: string | null): string {
  const time = zonedText([d.startsAt, d.endsAt], viewerZone, d.timeZone);
  return [time.local, `${d.of}, ${d.space}`, d.going === null ? null : d.going ? 'You are going' : 'No RSVP yet'].filter(Boolean).join(' · ');
}

function ThingCard({ item: { product, space }, path, imageSrc }: { item: MyProduct; path: string; imageSrc: Props['imageSrc'] }) {
  return (
    <ProductCard
      title={product.title}
      subtitle={space.name}
      coverSrc={product.coverPath ? imageSrc(product.coverPath) : undefined}
      href={platformOpenHref(space.slug, path)}
      headingLevel={3}
    />
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title}>
      <Stack gap="base">
        <Heading level={2} variant="subtitle">
          {title}
        </Heading>
        {children}
      </Stack>
    </section>
  );
}
