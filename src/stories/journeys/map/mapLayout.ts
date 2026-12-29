// Where everything on the journey map sits, in map pixels. Pure: data in, positions out.
// Screens stand in a row per band, their other states one row below. Arrows between neighbours go
// straight across; all others run through lanes between the two rows, one lane per overlap.
import type { MapBand, MapData, MapLink, MapState } from './mapTypes';

export type Box = { x: number; y: number; width: number; height: number };
export type PlacedScreen = MapState & Box & { stage: string; device: number; label: string; row: 0 | 1; column: number };
export type PlacedStage = Box & { id: string; title: string; number: number; count: number };
export type Tone = 'next' | 'ahead' | 'back';
export type Arrow = {
  from: string;
  to: string;
  tone: Tone;
  path: string;
  label: { lines: string[]; x: number; y: number; anchor: 'start' | 'middle' | 'end' };
};
export type MapLayout = { screens: PlacedScreen[]; stages: PlacedStage[]; arrows: Arrow[]; plans: Box; width: number; height: number };

const PAD = 48;
const SCREEN_GAP = 170;
const STAGE_GAP = 90;
const HEAD = 150;
/** Title line above a screen. */
export const TITLE = 36;
const LANE = 30;
const BAND_GAP = 110;
const PLAN_WIDTH = 560;
const CORNER = 12;
const LETTER = 9.5;
const LINE_LETTERS = 15;

/** A short label over several lines, no word cut. */
export function wrapLabel(text: string, letters = LINE_LETTERS): string[] {
  const lines = [''];
  for (const word of text.split(' ')) {
    const last = lines.at(-1)!;
    const longer = `${last} ${word}`.trim();
    if (last && longer.length > letters) lines.push(word);
    else lines[lines.length - 1] = longer;
  }
  return lines;
}

type Lane = { link: MapLink; from: PlacedScreen; to: PlacedScreen; x1: number; x2: number; row: number };

/** Lane arrows leave and reach a screen side by side, ordered by where they go: fewer crossings. */
function laneEnds(links: MapLink[], byId: Map<string, PlacedScreen>): Lane[] {
  const lanes = links.map((link): Lane => ({ link, from: byId.get(link.from)!, to: byId.get(link.to)!, x1: 0, x2: 0, row: 0 }));
  for (const screen of byId.values()) {
    const other = (l: Lane): number => (l.from === screen ? l.to : l.from).x;
    const mine = lanes.filter((l) => l.from === screen || l.to === screen).sort((a, b) => other(a) - other(b));
    mine.forEach((lane, i) => {
      const x = screen.x + (screen.width * (i + 1)) / (mine.length + 1);
      if (lane.from === screen) lane.x1 = x;
      else lane.x2 = x;
    });
  }
  return lanes;
}

/** Shortest first, each in the first lane where line and label touch nothing. Returns the lane count. */
function assignRows(lanes: Lane[]): number {
  const rows: [number, number][][] = [];
  for (const lane of [...lanes].sort((a, b) => Math.abs(a.x1 - a.x2) - Math.abs(b.x1 - b.x2))) {
    const label = lane.link.tap.length * LETTER + CORNER * 3;
    const ahead = lane.x2 > lane.x1;
    const left = Math.min(lane.x1 - (ahead ? 0 : label), lane.x2) - CORNER;
    const right = Math.max(lane.x1 + (ahead ? label : 0), lane.x2) + CORNER;
    let row = rows.findIndex((taken) => taken.every(([l, r]) => right < l || left > r));
    if (row < 0) row = rows.push([]) - 1;
    rows[row]!.push([left, right]);
    lane.row = row;
  }
  return rows.length;
}

function laneArrow({ link, from, to, x1, x2, row }: Lane, picturesEnd: number): Arrow {
  const ahead = x2 > x1;
  const way = ahead ? 1 : -1;
  const y = picturesEnd + TITLE + row * LANE;
  const round = Math.min(CORNER, Math.abs(x2 - x1) / 2);
  const start = from.row ? from.y - 6 : picturesEnd + 6;
  const end = to.row ? to.y - 12 : picturesEnd + 14;
  const leave = start < y ? -round : round;
  const reach = end < y ? -round : round;
  return {
    from: link.from,
    to: link.to,
    tone: ahead ? 'ahead' : 'back',
    path: `M${x1} ${start}V${y + leave}Q${x1} ${y} ${x1 + way * round} ${y}H${x2 - way * round}Q${x2} ${y} ${x2} ${y + reach}V${end}`,
    label: { lines: [link.tap], x: x1 + way * 18, y: y - 6, anchor: ahead ? 'start' : 'end' },
  };
}

function nextArrow(link: MapLink, from: PlacedScreen, to: PlacedScreen): Arrow {
  const y = from.y + TITLE + (from.height - TITLE) * 0.45;
  const [x1, x2] = [from.x + from.width + 8, to.x - 14];
  return { from: link.from, to: link.to, tone: 'next', path: `M${x1} ${y}H${x2}`, label: { lines: wrapLabel(link.tap), x: (x1 + x2) / 2, y: y - 12, anchor: 'middle' } };
}

/** Between a screen and its own other state. */
function stateArrow(link: MapLink, from: PlacedScreen, to: PlacedScreen, picturesEnd: number): Arrow {
  const x = from.x + from.width - 34;
  const state = from.row ? from : to;
  const path = from.row ? `M${x} ${state.y - 6}V${picturesEnd + 14}` : `M${x} ${picturesEnd + 6}V${state.y - 14}`;
  return { from: link.from, to: link.to, tone: 'next', path, label: { lines: [link.tap], x: x - 12, y: state.y - 22, anchor: 'end' } };
}

const isNext = (a: PlacedScreen, b: PlacedScreen): boolean => a.row === b.row && b.column === a.column + 1;

function placeBand(band: MapBand, links: readonly MapLink[], top: number, firstNumber: number) {
  const screens: PlacedScreen[] = [];
  const stages: PlacedStage[] = [];
  const size = { width: band.width, height: band.height + TITLE };
  let x = 0;
  let column = 0;
  band.stages.forEach((stage, i) => {
    const left = x;
    x += PAD;
    stage.screens.forEach(({ states = [], ...screen }, k) => {
      const place = { ...size, x, y: top + HEAD, stage: stage.title, device: band.device, column };
      screens.push({ ...screen, ...place, label: screen.title, row: 0 });
      for (const s of states) screens.push({ ...s, ...place, label: s.title, title: `${screen.title}: ${s.title}`, row: 1 });
      column += 1;
      x += band.width + (k < stage.screens.length - 1 ? SCREEN_GAP : 0);
    });
    x += PAD;
    stages.push({ id: stage.id, title: stage.title, number: firstNumber + i, count: stage.screens.length, x: left, y: top, width: x - left, height: 0 });
    x += STAGE_GAP;
  });

  const byId = new Map(screens.map((s) => [s.id, s]));
  const drawn = links.filter((l) => !l.listOnly && byId.has(l.from) && byId.has(l.to));
  const ends = (l: MapLink) => [byId.get(l.from)!, byId.get(l.to)!] as const;
  const across = drawn.filter((l) => isNext(...ends(l)));
  const between = drawn.filter((l) => ends(l)[0].column === ends(l)[1].column);
  const lanes = laneEnds(drawn.filter((l) => !across.includes(l) && !between.includes(l)), byId);
  const picturesEnd = top + HEAD + size.height;
  const statesTop = picturesEnd + assignRows(lanes) * LANE + 70;
  for (const s of screens) if (s.row) s.y = statesTop;
  const bottom = statesTop + size.height + PAD;
  for (const s of stages) s.height = bottom - top;

  const arrows = [
    ...across.map((l) => nextArrow(l, ...ends(l))),
    ...between.map((l) => stateArrow(l, ...ends(l), picturesEnd)),
    ...lanes.map((l) => laneArrow(l, picturesEnd)),
  ];
  return { screens, stages, arrows, right: x, bottom };
}

export function layoutMap({ bands, links }: MapData): MapLayout {
  const all: Pick<MapLayout, 'screens' | 'stages' | 'arrows'> = { screens: [], stages: [], arrows: [] };
  let top = 0;
  let plans: Box = { x: 0, y: 0, width: PLAN_WIDTH, height: 0 };
  let width = 0;
  for (const band of bands) {
    const placed = placeBand(band, links, top, all.stages.length + 1);
    all.screens.push(...placed.screens);
    all.stages.push(...placed.stages);
    all.arrows.push(...placed.arrows);
    plans = { x: placed.right, y: top, width: PLAN_WIDTH, height: placed.bottom - top };
    width = Math.max(width, placed.right - STAGE_GAP);
    top = placed.bottom + BAND_GAP;
  }
  return { ...all, plans, width: Math.max(width, plans.x + plans.width), height: top - BAND_GAP };
}
