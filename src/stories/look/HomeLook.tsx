// Sample of Home in the new look, for a member. Words mostly from the sample data.
import { ButtonLink } from '@/components/ui/links';
import { Look, type LookId, Rope, Tile } from './Look';
import css from './look.module.css';

const NAV = [{ label: 'Home', href: '#', current: true }, ...['Discover', 'Community', 'Events', 'Members', 'Account'].map((label) => ({ label, href: '#' }))];
const DONE = 2;
const STEPS = 6;
const MINE = [
  { kind: 'Program', title: 'Pattern Pack', tone: 'soft' },
  { kind: 'Coaching', title: 'Private Coaching', tone: 'light' },
  { kind: 'Club', title: 'Rope Book Club', tone: 'clay' },
] as const;
const DATES = [
  { title: 'Chapter one', when: 'Fri 1 January, 3:00' },
  { title: 'Chapter two', when: 'Fri 8 January, 3:00' },
];

export function HomeLook({ look }: { look: LookId }) {
  return (
    <Look look={look} name="Discover Kinbaku" links={NAV}>
      <div className={css.width}>
        <div className={css.pageHead}>
          <h1>Home</h1>
          <div className={css.switch}>
            <ButtonLink href="#" size="sm" current>
              List
            </ButtonLink>
            <ButtonLink href="#" size="sm" variant="ghost">
              Calendar
            </ButtonLink>
          </div>
        </div>
        <div className={css.mosaic}>
          <Tile size="big" tone="deep">
            <div className={css.picture}>
              <Rope />
            </div>
            <h2>Shibari 101</h2>
            <p>{`Alexander · ${DONE} of ${STEPS} steps`}</p>
            <div className={css.track}>
              <span style={{ width: `${(DONE / STEPS) * 100}%` }} />
            </div>
            <div className={css.action}>
              <ButtonLink href="#" size="lg">
                Continue
              </ButtonLink>
            </div>
          </Tile>
          <Tile size="wide" tone="clay">
            <p className={css.small}>Next meeting: Fri 1 January, 3:00</p>
            <h2>
              <a className={css.tileLink} href="#">
                Chapter one
              </a>
            </h2>
            <p>Rope Book Club, Alexander</p>
          </Tile>
          <Tile tone="light">
            <p className={css.number}>1</p>
            <h2>
              <a className={css.tileLink} href="#">
                new message
              </a>
            </h2>
          </Tile>
          <Tile tone="soft">
            <p className={css.number}>2</p>
            <h2>
              <a className={css.tileLink} href="#">
                updates
              </a>
            </h2>
          </Tile>
        </div>
        <section className={css.section}>
          <h2>Also yours</h2>
          <div className={css.mosaic}>
            {MINE.map(({ kind, title, tone }) => (
              <Tile key={title} size="third" tone={tone}>
                <p className={css.small}>{kind} · Alexander</p>
                <h3>
                  <a className={css.tileLink} href="#">
                    {title}
                  </a>
                </h3>
              </Tile>
            ))}
          </div>
        </section>
        <section className={css.section}>
          <h2>Coming up</h2>
          <ul className={css.rows}>
            {DATES.map(({ title, when }) => (
              <li key={title} className={css.row}>
                <a className={css.tileLink} href="#">
                  {title}
                </a>
                <span>{when} · Rope Book Club</span>
              </li>
            ))}
          </ul>
        </section>
        <section className={css.section}>
          <h2>More from your spaces</h2>
          <div className={css.mosaic}>
            <Tile size="full">
              <p className={css.small}>Program · Alexander</p>
              <h3>
                <a className={css.tileLink} href="#">
                  Second steps
                </a>
              </h3>
              <p>€80.00</p>
            </Tile>
          </div>
        </section>
      </div>
    </Look>
  );
}
