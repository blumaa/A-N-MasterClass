// Zoom and position of the journey map: which part is on screen. Pure.
import type { Box } from './mapLayout';

/** Screen pixel = map pixel * zoom + x|y. */
export type View = { x: number; y: number; zoom: number };
export type Size = { width: number; height: number };

const MIN_ZOOM = 0.04;
const MAX_ZOOM = 2.5;
const EDGE = 16;
const STAGE_ZOOM = { min: 0.45, max: 0.8, height: 900 };

const clamp = (n: number, min: number, max: number): number => Math.min(max, Math.max(min, n));

/** Zooms by `factor`; the map point under (atX, atY) stays there. */
export function zoomBy(view: View, factor: number, atX: number, atY: number): View {
  const zoom = clamp(view.zoom * factor, MIN_ZOOM, MAX_ZOOM);
  const scale = zoom / view.zoom;
  return { zoom, x: atX - (atX - view.x) * scale, y: atY - (atY - view.y) * scale };
}

export const moveBy = (view: View, x: number, y: number): View => ({ ...view, x: view.x + x, y: view.y + y });

/** The whole map, centred. */
export function fitAll(map: Size, frame: Size): View {
  const zoom = clamp(Math.min((frame.width - EDGE * 2) / map.width, (frame.height - EDGE * 2) / map.height), MIN_ZOOM, MAX_ZOOM);
  return { zoom, x: (frame.width - map.width * zoom) / 2, y: (frame.height - map.height * zoom) / 2 };
}

/** A stage from its top left corner, large enough to read. */
export function showStage(stage: Box, frame: Size): View {
  const zoom = clamp((frame.height - EDGE * 2) / STAGE_ZOOM.height, STAGE_ZOOM.min, STAGE_ZOOM.max);
  return { zoom, x: EDGE - stage.x * zoom, y: EDGE - stage.y * zoom };
}

/** One screen in the middle, same zoom. */
export const centreOn = (view: View, box: Box, frame: Size): View => ({
  ...view,
  x: frame.width / 2 - (box.x + box.width / 2) * view.zoom,
  y: EDGE * 2 - box.y * view.zoom,
});

export function inView(view: View, box: Box, frame: Size): boolean {
  const left = box.x * view.zoom + view.x;
  const top = box.y * view.zoom + view.y;
  return left < frame.width && top < frame.height && left + box.width * view.zoom > 0 && top + box.height * view.zoom > 0;
}
