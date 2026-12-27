import { memo } from 'react';
import styles from './JourneyMap.module.css';
import type { Arrow, MapLayout, Tone } from './mapLayout';

const TONES: Tone[] = ['next', 'ahead', 'back'];
const LINE = 20;

type Props = { map: MapLayout; seen: (id: string) => boolean };

const keyOf = (a: Arrow): string => `${a.from} ${a.to}`;

export const MapArrows = memo(function MapArrows({ map, seen }: Props) {
  const dim = (a: Arrow) => !(seen(a.from) && seen(a.to)) || undefined;
  return (
    <svg className={styles.arrows} width={map.width} height={map.height} aria-hidden="true">
      <defs>
        {TONES.map((tone) => (
          <marker key={tone} id={`arrow-${tone}`} data-tone={tone} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto">
            <path d="M0 0L10 5L0 10z" />
          </marker>
        ))}
      </defs>
      {map.arrows.map((a) => (
        <path key={keyOf(a)} className={styles.line} data-tone={a.tone} data-dim={dim(a)} d={a.path} markerEnd={`url(#arrow-${a.tone})`} />
      ))}
      {/* Words last: no line runs over them. */}
      {map.arrows.map((a) => (
        <text key={keyOf(a)} data-tone={a.tone} data-dim={dim(a)} textAnchor={a.label.anchor}>
          {a.label.lines.map((line, i) => (
            <tspan key={line} x={a.label.x} y={a.label.y - (a.label.lines.length - 1 - i) * LINE}>
              {line}
            </tspan>
          ))}
        </text>
      ))}
    </svg>
  );
});
