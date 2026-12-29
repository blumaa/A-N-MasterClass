'use client';
// One screen large and usable, with what leads there and where it leads.
import { useEffect, useRef } from 'react';
import { Button, Heading, Stack, Text } from '@/components/ui/mds';
import styles from './JourneyMap.module.css';
import { LiveScreen } from './LiveScreen';
import type { PlacedScreen } from './mapLayout';
import type { MapLink } from './mapTypes';

const PHONE = { width: 390, height: 760 };
const DESK = { width: 960, height: 640 };
const PHONE_DEVICE = 600;

type Props = { screen: PlacedScreen; screens: readonly PlacedScreen[]; links: readonly MapLink[]; onOpen: (id: string) => void; onClose: () => void };

export function ScreenDetail({ screen, screens, links, onOpen, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);
  const titles = new Map(screens.map((s) => [s.id, s.title]));
  const size = screen.device < PHONE_DEVICE ? PHONE : DESK;

  const list = (title: string, rows: MapLink[], end: 'from' | 'to') =>
    rows.length > 0 && (
      <Stack gap="tight">
        <Heading level={3} variant="label">
          {title}
        </Heading>
        {rows.map((l) => (
          <button key={l[end]} type="button" className={styles.step} onClick={() => onOpen(l[end])}>
            <strong>{titles.get(l[end])}</strong>
            <span>
              {end === 'to' ? 'Tap' : 'From there, tap'}: {l.tap}
            </span>
          </button>
        ))}
      </Stack>
    );

  return (
    <dialog ref={dialog} className={styles.detail} aria-label={screen.title} onClose={onClose} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={styles.detailBody}>
        {/* First, so the keyboard starts on Close and not inside the screen. */}
        <div className={styles.about}>
          <Stack gap="base">
            <Button variant="secondary" onClick={onClose}>
              Close
            </Button>
            <Heading level={2} variant="title">{screen.title}</Heading>
            <Text tone="muted">
              {screen.stage}. Seen by: {screen.who.join(', ')}.
            </Text>
            <a href={`?path=/story/${screen.story}`} target="_top">
              Open its story
            </a>
            {list('Goes to', links.filter((l) => l.from === screen.id), 'to')}
            {list('Comes from', links.filter((l) => l.to === screen.id), 'from')}
          </Stack>
        </div>
        <div className={styles.large} style={size}>
          <LiveScreen key={screen.id} live story={screen.story} title={screen.title} device={screen.device} {...size} />
        </div>
      </div>
    </dialog>
  );
}
