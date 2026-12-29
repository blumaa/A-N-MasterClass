// Home (G35), list view, in the look of the organization's own space: big tile = program to go on with,
// beside it the next date and what is unread; below the rest of what the person has. Links are hand-offs:
// each opens on its own space, signed in there.
import { Row, Rows, Section } from '@/components/Look/Block';
import { Mosaic, Tile, TileAction, TileLink, TileNote, TileNumber, TilePicture, TileProgress, TileTitle, type TileTone } from '@/components/Look/Tile';
import { AppLink, ButtonLink } from '@/components/ui/links';
import { EmptyState, Stack } from '@/components/ui/mds';
import { frontPageHref, homeCalendarHref, openSpaceHref } from '@/lib/organizationPaths';
import { zonedText } from '@/lib/time/zonedText';
import type { CatalogItem } from '../api/catalog';
import type { MyKind, MyThings } from '../api/myThings';
import { programToGoOn, type HomeProgram } from '../homeProgram';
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

/** Counts of the top bar, spelled out. */
type HomeUnread = { messages: number; updates: number; messagesHref: string; updatesHref: string };

/** Rows before the list points at the calendar. */
export const NEXT_DATES = 8;

type HomeKind = Exclude<MyKind, 'program'>;
const KIND: Record<HomeKind, string> = { club: 'Club', coaching: 'Coaching' };
const KINDS: readonly HomeKind[] = ['coaching', 'club'];

type Props = {
  things: MyThings;
  dates: HomeDate[];
  viewerZone: string | null;
  programs: HomeProgram[];
  unread: HomeUnread;
  groups: HomeGroup[];
  /** Not bought or joined yet, in the person's spaces. */
  more: CatalogItem[];
  communityHref: string;
  /** Member page of a product on its space. */
  memberPath: Record<HomeKind, (slug: string) => string>;
  imageSrc: (path: string) => string;
};

export function Home({ things, dates, viewerZone, programs, unread, groups, more, communityHref, memberPath, imageSrc }: Props) {
  if (things.spaces.length === 0 && groups.length === 0) {
    return (
      <EmptyState
        title="Nothing here yet"
        description="Programs, clubs and coaching you join show up here. Find one on Discover, or say hello in the community."
        action={
          <Stack gap="base">
            <ButtonLink href={frontPageHref}>Go to Discover</ButtonLink>
            <AppLink href={communityHref}>Open the community</AppLink>
          </Stack>
        }
      />
    );
  }
  const now = programToGoOn(programs);
  const rest: Thing[] = [
    ...programs.filter((p) => p !== now).map((p) => ({ id: p.id, kind: 'Program', title: p.title, space: p.space, href: p.href, coverSrc: p.coverSrc, note: stepsText(p) })),
    ...KINDS.flatMap((kind) =>
      things.products[kind].map(({ product, space }) => ({
        id: product.id,
        kind: KIND[kind],
        title: product.title,
        space: space.name,
        href: openSpaceHref(space.slug, memberPath[kind](product.slug)),
        coverSrc: product.coverPath ? imageSrc(product.coverPath) : null,
      })),
    ),
  ];
  return (
    <div>
      <Mosaic label="Now">
        {now ? <ProgramNow program={now} /> : null}
        <NextDate date={dates[0]} viewerZone={viewerZone} />
        <Unread count={unread.messages} one="new message" many="new messages" href={unread.messagesHref} tone="light" />
        <Unread count={unread.updates} one="update" many="updates" href={unread.updatesHref} tone="soft" />
      </Mosaic>
      {rest.length > 0 ? (
        <Section title={now ? 'Also yours' : 'Yours'}>
          <Mosaic label={now ? 'Also yours' : 'Yours'}>
            {rest.map((thing, i) => (
              <ThingTile key={thing.id} thing={thing} tone={TONES[i % TONES.length]} />
            ))}
          </Mosaic>
        </Section>
      ) : null}
      {dates.length > 0 ? (
        <Section title="Coming up">
          <Stack gap="base">
            <Rows label="Coming up">
              {dates.slice(0, NEXT_DATES).map((d) => (
                <Row key={d.key} href={d.href} title={d.title}>
                  {rowText(d, viewerZone)}
                </Row>
              ))}
            </Rows>
            {dates.length > NEXT_DATES ? <AppLink href={homeCalendarHref}>See all in the calendar</AppLink> : null}
          </Stack>
        </Section>
      ) : null}
      {groups.length > 0 ? (
        <Section title="My groups">
          <Rows label="My groups">
            {groups.map((g) => (
              <Row key={g.id} href={g.href} title={g.title}>
                {g.of}
              </Row>
            ))}
          </Rows>
        </Section>
      ) : null}
      {things.spaces.length > 0 ? (
        <Section title="My spaces">
          <Rows label="My spaces">
            {things.spaces.map(({ space, address }) => (
              <Row key={space.id} href={openSpaceHref(space.slug, '/')} title={space.name}>
                {new URL(address).host}
              </Row>
            ))}
          </Rows>
        </Section>
      ) : null}
      {more.length > 0 ? (
        <Section title="More from your spaces">
          <CatalogCards mixed label="More from your spaces" items={more} />
        </Section>
      ) : null}
    </div>
  );
}

const TONES: readonly TileTone[] = ['soft', 'light', 'clay'];
type Thing = { id: string; kind: string; title: string; space: string; href: string; coverSrc: string | null; note?: string };

const stepsText = ({ completed, total }: HomeProgram): string => (total === 0 ? 'No steps yet' : `${completed} of ${total} steps`);
const ACTIONS: Record<HomeProgram['state'], string> = { new: 'Start', started: 'Continue', finished: 'Open' };

function ProgramNow({ program }: { program: HomeProgram }) {
  return (
    <Tile size="big" tone="deep">
      <TilePicture src={program.coverSrc} />
      <TileTitle level={2}>{program.title}</TileTitle>
      <p>{`${program.space} · ${stepsText(program)}`}</p>
      <TileProgress value={program.percent} label={`${program.title} progress`} valueText={stepsText(program)} />
      <TileAction>
        <ButtonLink href={program.href} size="lg">
          {ACTIONS[program.state]}
        </ButtonLink>
      </TileAction>
    </Tile>
  );
}

function NextDate({ date, viewerZone }: { date: HomeDate | undefined; viewerZone: string | null }) {
  return (
    <Tile size="wide" tone="clay">
      {date ? (
        <>
          <TileNote>{`Next: ${zonedText([date.startsAt], viewerZone, date.timeZone).local}`}</TileNote>
          <TileTitle level={2} href={date.href}>
            {date.title}
          </TileTitle>
          <p>{`${date.of}, ${date.space}`}</p>
        </>
      ) : (
        <TileTitle level={2}>No dates coming up</TileTitle>
      )}
    </Tile>
  );
}

function Unread({ count, one, many, href, tone }: { count: number; one: string; many: string; href: string; tone: TileTone }) {
  return (
    <Tile tone={tone}>
      <TileLink href={href}>
        <TileNumber>{count}</TileNumber> {count === 1 ? one : many}
      </TileLink>
    </Tile>
  );
}

function ThingTile({ thing, tone }: { thing: Thing; tone: TileTone }) {
  return (
    <Tile size="third" tone={tone}>
      <TilePicture src={thing.coverSrc} />
      <TileNote>{`${thing.kind} · ${thing.space}`}</TileNote>
      <TileTitle level={3} href={thing.href}>
        {thing.title}
      </TileTitle>
      {thing.note ? <p>{thing.note}</p> : null}
    </Tile>
  );
}

const localTime = (d: HomeDate, viewerZone: string | null): string => zonedText([d.startsAt, d.endsAt], viewerZone, d.timeZone).local;

function rowText(d: HomeDate, viewerZone: string | null): string {
  return [localTime(d, viewerZone), `${d.of}, ${d.space}`, d.going === null ? null : d.going ? 'You are going' : 'No RSVP yet'].filter(Boolean).join(' · ');
}
