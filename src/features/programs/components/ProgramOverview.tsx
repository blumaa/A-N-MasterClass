// A program's own page, in the space's look: bar, hero, at a glance, lessons, buy or certificate.
import type { ReactNode } from 'react';
import { Band, Hero, Section } from '@/components/Look/Block';
import { Mosaic, Tile, TileNote, TileNumber, TileProgress, TileTitle } from '@/components/Look/Tile';
import { surface } from '@/components/Look/surface';
import { AppLink, ButtonLink } from '@/components/ui/links';
import { Badge, Text } from '@/components/ui/mds';
import { accessLabel } from '../accessLabel';
import type { Outline, OutlineLesson, OutlineStep } from '../api/outline';
import { certificateHref, stepHref } from '../paths';
import { percent } from '../progress';
import styles from './ProgramOverview.module.css';

type Props = {
  outline: Outline;
  now: Date;
  coverSrc: string | null;
  /** How to get it, for people who do not have it. null = not for sale. */
  offer: { price: string; href: string; label: string } | null;
  /** Share controls of an earned certificate. */
  share?: ReactNode;
};

const count = (n: number, one: string): string => `${n} ${n === 1 ? one : `${one}s`}`;
const GAIN = 'Opens every step.';

export function ProgramOverview({ outline, now, coverSrc, offer, share }: Props) {
  const { program, lessons, completed, total, continueStepId, hasAccess, certificateReady } = outline;
  const start = hasAccess && continueStepId ? { href: stepHref(program.slug, continueStepId), label: completed > 0 ? 'Continue' : 'Start' } : null;
  const main = hasAccess ? start : offer;
  const openLesson = lessons.find((l) => l.steps.some((s) => s.id === continueStepId)) ?? lessons[0];
  const lessonsTitle = `${count(lessons.length, 'lesson')}, ${count(total, 'step')}`;
  return (
    <div>
      <div className={surface('bar', styles.bar)}>
        <div className={styles.barRow}>
          <span className={styles.barTitle}>{program.title}</span>
          <nav aria-label="On this page" className={styles.parts}>
            <AppLink href="#glance" variant="plain">
              At a glance
            </AppLink>
            <AppLink href="#lessons" variant="plain">
              Lessons
            </AppLink>
          </nav>
          {main ? (
            <ButtonLink href={main.href} size="sm">
              {main.label}
            </ButtonLink>
          ) : null}
        </div>
      </div>
      <Hero title={program.title} lead={program.subtitle} picture={coverSrc}>
        {main ? (
          <ButtonLink href={main.href} size="lg">
            {hasAccess || !offer ? main.label : `${offer.label}, ${offer.price}`}
          </ButtonLink>
        ) : null}
      </Hero>
      <Section id="glance" title="At a glance">
        <Mosaic label="At a glance">
          <Tile size="wide" tone="clay">
            {hasAccess ? (
              <Progress completed={completed} total={total} />
            ) : offer ? (
              <>
                <TileNumber>{offer.price}</TileNumber>
                <p>{GAIN}</p>
              </>
            ) : (
              <>
                <TileTitle level={3}>Not for sale right now</TileTitle>
                <p>Ask the instructor for access.</p>
              </>
            )}
          </Tile>
          <Tile tone="light">
            <TileNumber>{lessons.length}</TileNumber>
            <p>{lessons.length === 1 ? 'lesson' : 'lessons'}</p>
          </Tile>
          <Tile tone="soft">
            {program.certificates ? (
              <TileTitle level={3}>Certificate at the end</TileTitle>
            ) : (
              <>
                <TileNumber>{total}</TileNumber>
                <p>{total === 1 ? 'step' : 'steps'}</p>
              </>
            )}
          </Tile>
        </Mosaic>
      </Section>
      {lessons.length > 0 ? (
        <Section id="lessons" title={lessonsTitle}>
          <div className={styles.lessons}>
            {lessons.map((lesson) => (
              <LessonBox key={lesson.id} program={program.slug} lesson={lesson} open={lesson === openLesson} hasAccess={hasAccess} now={now} />
            ))}
          </div>
        </Section>
      ) : null}
      {certificateReady ? (
        <Section title="Your certificate">
          <div className={styles.certificate}>
            <ButtonLink href={certificateHref(program.slug)} download>
              Download certificate
            </ButtonLink>
            {share}
          </div>
        </Section>
      ) : null}
      {!hasAccess && offer ? (
        <Band title={program.title} text={`${offer.price}. ${GAIN}`}>
          <ButtonLink href={offer.href} size="lg">
            {offer.label}
          </ButtonLink>
        </Band>
      ) : null}
    </div>
  );
}

function Progress({ completed, total }: { completed: number; total: number }) {
  const pct = percent(completed, total);
  const summary = `${completed} of ${total} steps complete`;
  return (
    <>
      <TileNumber>{`${pct}%`}</TileNumber>
      <TileNote>{summary}</TileNote>
      <TileProgress value={pct} label="Program progress" valueText={summary} />
    </>
  );
}

type LessonProps = { program: string; lesson: OutlineLesson; open: boolean; hasAccess: boolean; now: Date };

function LessonBox({ program, lesson, open, hasAccess, now }: LessonProps) {
  // Without the program every lesson is closed for the same reason: the page says it once, as the price.
  const lock = hasAccess ? accessLabel(lesson.access, now) : null;
  const steps = lesson.steps.length;
  return (
    <details name="lesson" className={styles.lesson} open={open}>
      <summary>
        <h3>{lesson.title}</h3>
        <span className={styles.count}>{hasAccess ? `${lesson.completed} of ${count(steps, 'step')}` : count(steps, 'step')}</span>
      </summary>
      <div className={styles.inside}>
        {lock ? <Text tone="muted">{lock}</Text> : null}
        <ol className={styles.steps}>
          {lesson.steps.map((step) => (
            <StepRow key={step.id} program={program} step={step} hasAccess={hasAccess} />
          ))}
        </ol>
      </div>
    </details>
  );
}

function StepRow({ program, step, hasAccess }: { program: string; step: OutlineStep; hasAccess: boolean }) {
  return (
    <li className={styles.step}>
      {hasAccess ? (
        <span role="img" className={styles.mark} aria-label={step.done ? 'Complete' : 'Not complete'}>
          {step.done ? '✓' : '○'}
        </span>
      ) : null}
      {step.access.kind === 'open' ? (
        <AppLink href={stepHref(program, step.id)} variant="plain">
          {step.title}
        </AppLink>
      ) : (
        <span>{step.title}</span>
      )}
      {step.status === 'draft' ? <Badge tone="warning">Draft</Badge> : null}
    </li>
  );
}
