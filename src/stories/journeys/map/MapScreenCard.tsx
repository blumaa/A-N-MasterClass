'use client';
// One screen on the map: its name, then the screen itself. The whole card opens it large.
import { memo, useCallback } from 'react';
import styles from './JourneyMap.module.css';
import { LiveScreen } from './LiveScreen';
import { TITLE, type PlacedScreen } from './mapLayout';

type Props = {
  screen: PlacedScreen;
  started: boolean;
  dim: boolean;
  onReady: (id: string) => void;
  onOpen: (id: string) => void;
  onFocus: (screen: PlacedScreen) => void;
};

export const MapScreenCard = memo(function MapScreenCard({ screen, started, dim, onReady, onOpen, onFocus }: Props) {
  const { id, x, y, width, height } = screen;
  const pictureHeight = height - TITLE;
  const ready = useCallback(() => onReady(id), [onReady, id]);
  return (
    <div className={styles.screen} data-dim={dim || undefined} style={{ left: x, top: y, width, height }}>
      <div className={styles.name} style={{ height: TITLE }}>
        {screen.label}
      </div>
      <div className={styles.picture} style={{ height: pictureHeight }}>
        {started && <LiveScreen story={screen.story} title={screen.title} device={screen.device} width={width} height={pictureHeight} onReady={ready} />}
      </div>
      <button
        type="button"
        className={styles.open}
        aria-label={`Open ${screen.title}`}
        onClick={() => onOpen(id)}
        onFocus={(e) => e.currentTarget.matches(':focus-visible') && onFocus(screen)}
      />
    </div>
  );
});
