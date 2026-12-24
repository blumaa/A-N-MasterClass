// My activity (G33), list view: next dates, then programs, coaching, clubs and spaces of every space.
// Links are hand-offs: each opens on its own space, signed in there.
import type { ReactNode } from 'react';
import { ProductCard, ProductCardGrid } from '@/components/ProductCard/ProductCard';
import { AppLink, LinkRow } from '@/components/ui/links';
import { Badge, EmptyState, Heading, ListGroup, Stack, Text } from '@/components/ui/mds';
import { platformActivityCalendarHref, platformHomeHref, platformOpenHref } from '@/lib/platformPaths';
import { zonedText } from '@/lib/time/zonedText';
import type { MyKind, MyProduct, MyThings } from '../api/activity';

/** Meeting of a joined club or a coaching session. `of`: the club or coaching. going null = no RSVP. */
export type ActivityDate = {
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

/** Rows before the list points at the calendar. */
export const NEXT_DATES = 8;

const KIND: Record<ActivityDate['kind'], string> = { club: 'Club', coaching: 'Coaching' };
const SECTIONS: readonly { kind: MyKind; title: string }[] = [
  { kind: 'program', title: 'My programs' },
  { kind: 'coaching', title: 'My coaching' },
  { kind: 'club', title: 'My clubs' },
];

type Props = {
  things: MyThings;
  dates: ActivityDate[];
  viewerZone: string | null;
  /** Member page of a product on its space. */
  memberPath: Record<MyKind, (slug: string) => string>;
  imageSrc: (path: string) => string;
};

export function Activity({ things, dates, viewerZone, memberPath, imageSrc }: Props) {
  if (things.spaces.length === 0) {
    return (
      <EmptyState
        title="Nothing here yet"
        description="Programs, clubs and coaching you join show up here."
        action={<AppLink href={platformHomeHref}>Discover spaces</AppLink>}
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
        {dates.length > NEXT_DATES ? <AppLink href={platformActivityCalendarHref}>See all in the calendar</AppLink> : null}
      </Section>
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
      <Section title="My spaces">
        <ListGroup aria-label="My spaces">
          {things.spaces.map(({ space, address }) => (
            <LinkRow key={space.id} href={platformOpenHref(space.slug, '/')} title={space.name} description={new URL(address).host} />
          ))}
        </ListGroup>
      </Section>
    </Stack>
  );
}

function rowText(d: ActivityDate, viewerZone: string | null): string {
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
