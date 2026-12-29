'use client';
// Journey map: every screen of the app by stage, with arrows for what you tap. Drag and zoom.
import { useCallback, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/mds';
import styles from './JourneyMap.module.css';
import { MapArrows } from './MapArrows';
import { layoutMap, type PlacedScreen } from './mapLayout';
import { MapScreenCard } from './MapScreenCard';
import { WHO, type MapData, type Who } from './mapTypes';
import { centreOn, fitAll, inView, showStage, zoomBy } from './mapView';
import { ScreenDetail } from './ScreenDetail';
import { useLoadQueue } from './useLoadQueue';
import { usePanZoom } from './usePanZoom';

const ZOOM_STEP = 1.3;

export function JourneyMap({ data }: { data: MapData }) {
  const map = useMemo(() => layoutMap(data), [data]);
  const frame = useRef<HTMLDivElement>(null);
  const { view, setView, size, wasTap } = usePanZoom(frame, (s) => showStage(map.stages[0]!, s));
  const [who, setWho] = useState<Who | ''>('');
  const [arrows, setArrows] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);

  const seenBy = useMemo(() => new Map(map.screens.map((s) => [s.id, who === '' || s.who.includes(who)])), [map, who]);
  const seen = useCallback((id: string) => seenBy.get(id) ?? false, [seenBy]);
  const { started, onReady } = useLoadQueue(map.screens.filter((s) => inView(view, s, size)).map((s) => s.id));
  const open = map.screens.find((s) => s.id === openId);

  const openScreen = useCallback((id: string) => wasTap() && setOpenId(id), [wasTap]);
  const focusScreen = useCallback(
    (s: PlacedScreen) => {
      // The browser scrolls a focused button into view itself; the map moves instead.
      frame.current?.scrollTo(0, 0);
      setView((v) => centreOn(v, s, { width: frame.current!.clientWidth, height: frame.current!.clientHeight }));
    },
    [setView],
  );
  const zoom = (factor: number) => setView((v) => zoomBy(v, factor, size.width / 2, size.height / 2));
  const pickWho = (next: Who | '') => {
    setWho(next);
    const first = next && map.screens.find((s) => s.who.includes(next));
    const stage = first && map.stages.find((s) => s.title === first.stage);
    if (stage) setView(showStage(stage, size));
  };

  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <div className={styles.controls}>
          <h1>Journey map</h1>
          <label>
            Show{' '}
            <select value={who} onChange={(e) => pickWho(e.target.value as Who | '')}>
              <option value="">everyone</option>
              {WHO.map((w) => (
                <option key={w}>{w}</option>
              ))}
            </select>
          </label>
          <Button variant="secondary" size="sm" onClick={() => setArrows(!arrows)}>
            {arrows ? 'Hide arrows' : 'Show arrows'}
          </Button>
        </div>
        <nav className={styles.stages} aria-label="Jump to a stage">
          {map.stages.map((s) => (
            <Button key={s.id} variant="ghost" size="sm" onClick={() => setView(showStage(s, size))}>
              {s.title}
            </Button>
          ))}
          <Button variant="ghost" size="sm" onClick={() => setView(showStage(map.plans, size))}>
            Being built
          </Button>
        </nav>
      </header>

      <main ref={frame} className={styles.frame} style={{ backgroundPosition: `${view.x}px ${view.y}px` }}>
        <div className={styles.world} style={{ width: map.width, height: map.height, transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})` }}>
          {map.stages.map((s) => (
            <section key={s.id} className={styles.stage} style={{ left: s.x, top: s.y, width: s.width, height: s.height }} aria-label={s.title}>
              <h2>
                <small>
                  Stage {s.number} · {s.count} screens
                </small>
                {s.title}
              </h2>
            </section>
          ))}
          <section className={styles.plans} style={{ left: map.plans.x, top: map.plans.y, width: map.plans.width, height: map.plans.height }}>
            <h2>
              <small>No screens yet</small>
              Being built
            </h2>
            {data.plans.map((p) => (
              <p key={p.title}>
                <strong>{p.title}</strong>
                {p.text}
              </p>
            ))}
          </section>
          {arrows && <MapArrows map={map} seen={seen} />}
          {map.screens.map((s) => (
            <MapScreenCard key={s.id} screen={s} started={started.has(s.id)} dim={!seen(s.id)} onReady={onReady} onOpen={openScreen} onFocus={focusScreen} />
          ))}
        </div>
      </main>

      <ul className={styles.key} aria-label="Arrows">
        <li data-tone="next">Next screen</li>
        <li data-tone="ahead">Jump ahead</li>
        <li data-tone="back">Jump back</li>
      </ul>
      <div className={styles.zoom}>
        <Button variant="ghost" size="sm" aria-label="Zoom out" onClick={() => zoom(1 / ZOOM_STEP)}>
          −
        </Button>
        <output>{Math.round(view.zoom * 100)}%</output>
        <Button variant="ghost" size="sm" aria-label="Zoom in" onClick={() => zoom(ZOOM_STEP)}>
          +
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setView(fitAll(map, size))}>
          Whole map
        </Button>
      </div>
      {open && <ScreenDetail screen={open} screens={map.screens} links={data.links} onOpen={setOpenId} onClose={() => setOpenId(null)} />}
    </div>
  );
}
