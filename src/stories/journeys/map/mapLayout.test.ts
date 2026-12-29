import { describe, expect, it } from 'vitest';
import { JOURNEY_MAP } from './mapData';
import { layoutMap, wrapLabel, type Box } from './mapLayout';

const map = layoutMap(JOURNEY_MAP);
const overlap = (a: Box, b: Box): boolean => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

describe('journey map data', () => {
  it('names every screen once, and links only screens it has', () => {
    const ids = map.screens.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const l of JOURNEY_MAP.links) expect(ids).toEqual(expect.arrayContaining([l.from, l.to]));
  });
});

describe('layoutMap', () => {
  it('no two screens or stages cover each other', () => {
    for (const list of [map.screens, [...map.stages, map.plans]] as Box[][])
      list.forEach((a, i) => list.slice(i + 1).forEach((b) => expect(overlap(a, b), JSON.stringify([a, b])).toBe(false)));
  });

  it('keeps every screen inside its stage, and all inside the map', () => {
    for (const s of map.screens) {
      const stage = map.stages.find((x) => x.title === s.stage)!;
      expect(s.x).toBeGreaterThan(stage.x);
      expect(s.y + s.height).toBeLessThan(stage.y + stage.height);
    }
    for (const b of [...map.stages, map.plans]) {
      expect(b.x + b.width).toBeLessThanOrEqual(map.width);
      expect(b.y + b.height).toBeLessThanOrEqual(map.height);
    }
  });

  it('draws one arrow per link, except the list-only and the ones between bands', () => {
    const drawn = JOURNEY_MAP.links.filter((l) => !l.listOnly);
    expect(map.arrows).toHaveLength(drawn.length);
    expect(map.arrows.find((a) => a.from === 'community' && a.to === 'home')?.tone).toBe('back');
    expect(map.arrows.find((a) => a.from === 'home' && a.to === 'calendar')?.tone).toBe('next');
    expect(map.arrows.find((a) => a.from === 'home' && a.to === 'step')?.tone).toBe('ahead');
  });
});

it('wrapLabel cuts between words only', () => {
  expect(wrapLabel('Open space page')).toEqual(['Open space page']);
  expect(wrapLabel('Notification settings')).toEqual(['Notification', 'settings']);
});
