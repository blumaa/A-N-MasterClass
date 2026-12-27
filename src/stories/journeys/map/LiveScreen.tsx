'use client';
// A screen story in its own frame, laid out for its device and shrunk to `width`.
import { useEffect, useRef, type CSSProperties } from 'react';
import styles from './JourneyMap.module.css';

const LOOK_EVERY = 150;
/** A screen that never reports back must not hold up the others. */
const GIVE_UP = 20_000;
/** Classes Storybook puts on the body once a story is drawn, or failed. */
const DRAWN = /sb-show-(main|errordisplay|nopreview)/;

export const storyFrame = (story: string): string => `iframe.html?id=${story}&viewMode=story`;

type Props = { story: string; title: string; device: number; width: number; height: number; live?: boolean; onReady?: () => void };

export function LiveScreen({ story, title, device, width, height, live = false, onReady }: Props) {
  const frame = useRef<HTMLIFrameElement>(null);
  const scale = width / device;

  useEffect(() => {
    if (!onReady) return;
    const from = Date.now();
    const look = setInterval(() => {
      if (!DRAWN.test(frame.current?.contentDocument?.body?.className ?? '') && Date.now() - from < GIVE_UP) return;
      clearInterval(look);
      onReady();
    }, LOOK_EVERY);
    return () => clearInterval(look);
  }, [onReady]);

  const size = { width: device, height: height / scale, '--screen-scale': scale } as CSSProperties;
  return (
    <iframe ref={frame} className={styles.live} data-live={live || undefined} style={size} src={storyFrame(story)} title={title} tabIndex={live ? 0 : -1} />
  );
}
