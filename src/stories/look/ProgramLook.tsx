// Sample of the program page in the new look, for someone who has not bought it. Words from the sample data.
import { ButtonLink } from '@/components/ui/links';
import { Look, LookLinks, Rope, Tile } from './Look';
import css from './look.module.css';

const LESSONS = [
  { title: 'Welcome', steps: ['Introduction', 'Safety first'] },
  { title: 'Basics', steps: ['Single column tie', 'Double column tie'] },
  { title: 'Week two', steps: ['Putting it together'] },
  { title: 'Live session replay', steps: ['Replay'] },
];
const STEPS = LESSONS.reduce((sum, l) => sum + l.steps.length, 0);
const NAV = ['Blog', 'Clubs', 'Community', 'Join free', 'Sign in'].map((label) => ({ label, href: '#' }));
const PARTS = [
  { label: 'At a glance', href: '#glance' },
  { label: 'Lessons', href: '#lessons' },
];

const stepCount = (n: number): string => (n === 1 ? '1 step' : `${n} steps`);

export function ProgramLook() {
  return (
    <Look name="Alexander" links={NAV}>
      <div className={css.bar}>
        <div className={`${css.width} ${css.barRow}`}>
          <span className={css.barTitle}>Shibari 101</span>
          <LookLinks label="On this page" links={PARTS} />
          <ButtonLink href="#" size="sm">
            Buy now
          </ButtonLink>
        </div>
      </div>
      <div className={css.hero}>
        <div className={`${css.width} ${css.heroRow}`}>
          <div className={css.heroText}>
            <h1>Shibari 101</h1>
            <p className={css.lead}>Foundations, safety, first ties</p>
            <ButtonLink href="#" size="lg">
              Buy now, €120.00
            </ButtonLink>
          </div>
          <Rope />
        </div>
      </div>
      <section id="glance" className={`${css.width} ${css.section}`}>
        <h2>At a glance</h2>
        <div className={css.mosaic}>
          <Tile size="big" tone="deep">
            <div className={css.picture}>
              <Rope />
            </div>
            <h3>Start with safety, then your first ties</h3>
          </Tile>
          <Tile size="wide" tone="clay">
            <p className={css.number}>€120</p>
            <p>Opens every step</p>
          </Tile>
          <Tile tone="light">
            <p className={css.number}>{LESSONS.length}</p>
            <p>lessons</p>
          </Tile>
          <Tile tone="soft">
            <h3>Replay of a live session</h3>
          </Tile>
        </div>
      </section>
      <section id="lessons" className={`${css.width} ${css.section}`}>
        <h2>{`${LESSONS.length} lessons, ${stepCount(STEPS)}`}</h2>
        <div className={css.lessons}>
          {LESSONS.map((lesson, i) => (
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
            <h2>Shibari 101</h2>
            <p>€120.00. Opens every step.</p>
          </div>
          <ButtonLink href="#" size="lg">
            Buy now
          </ButtonLink>
        </div>
      </section>
    </Look>
  );
}
