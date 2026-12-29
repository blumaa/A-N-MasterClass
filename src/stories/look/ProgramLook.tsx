// Sample of the program page, for someone who has not bought it.
import { ButtonLink } from '@/components/ui/links';
import { Look, type LookId, LookLinks, Tile } from './Look';
import css from './look.module.css';
import type { SampleProgram } from './programs';

const NAV = ['Blog', 'Clubs', 'Community', 'Join free', 'Sign in'].map((label) => ({ label, href: '#' }));
const PARTS = [
  { label: 'At a glance', href: '#glance' },
  { label: 'Lessons', href: '#lessons' },
];

const stepCount = (n: number): string => (n === 1 ? '1 step' : `${n} steps`);

export function ProgramLook({ look, program }: { look: LookId; program: SampleProgram }) {
  const { space, title, lead, price, intro, extra, lessons, Drawing } = program;
  const steps = lessons.reduce((sum, l) => sum + l.steps.length, 0);
  return (
    <Look look={look} name={space} links={NAV}>
      <div className={css.bar}>
        <div className={`${css.width} ${css.barRow}`}>
          <span className={css.barTitle}>{title}</span>
          <LookLinks label="On this page" links={PARTS} />
          <ButtonLink href="#" size="sm">
            Buy now
          </ButtonLink>
        </div>
      </div>
      <div className={css.hero}>
        <div className={`${css.width} ${css.heroRow}`}>
          <div className={css.heroText}>
            <h1>{title}</h1>
            <p className={css.lead}>{lead}</p>
            <ButtonLink href="#" size="lg">
              {`Buy now, €${price}.00`}
            </ButtonLink>
          </div>
          <Drawing />
        </div>
      </div>
      <section id="glance" className={`${css.width} ${css.section}`}>
        <h2>At a glance</h2>
        <div className={css.mosaic}>
          <Tile size="big" tone="deep">
            <div className={css.picture}>
              <Drawing />
            </div>
            <h3>{intro}</h3>
          </Tile>
          <Tile size="wide" tone="clay">
            <p className={css.number}>€{price}</p>
            <p>Opens every step</p>
          </Tile>
          <Tile tone="light">
            <p className={css.number}>{lessons.length}</p>
            <p>lessons</p>
          </Tile>
          <Tile tone="soft">
            <h3>{extra}</h3>
          </Tile>
        </div>
      </section>
      <section id="lessons" className={`${css.width} ${css.section}`}>
        <h2>{`${lessons.length} lessons, ${stepCount(steps)}`}</h2>
        <div className={css.lessons}>
          {lessons.map((lesson, i) => (
            <details key={lesson.title} name="lesson" className={css.lesson} open={i === 0}>
              <summary>
                {lesson.title}
                <span className={css.small}>{stepCount(lesson.steps.length)}</span>
              </summary>
              <ul>
                {lesson.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ul>
            </details>
          ))}
        </div>
        <div className={css.end}>
          <div>
            <h2>{title}</h2>
            <p>{`€${price}.00. Opens every step.`}</p>
          </div>
          <ButtonLink href="#" size="lg">
            Buy now
          </ButtonLink>
        </div>
      </section>
    </Look>
  );
}
