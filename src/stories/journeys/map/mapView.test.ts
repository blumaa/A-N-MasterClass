import { describe, expect, it } from 'vitest';
import { centreOn, fitAll, inView, moveBy, showStage, zoomBy } from './mapView';

const frame = { width: 1000, height: 800 };
const box = { x: 2000, y: 100, width: 300, height: 650 };

describe('map view', () => {
  it('zooms around the pointer and stops at the limits', () => {
    const v = zoomBy({ x: 10, y: 20, zoom: 0.5 }, 2, 110, 220);
    expect(v).toEqual({ zoom: 1, x: -90, y: -180 });
    expect(zoomBy(v, 1000, 0, 0).zoom).toBe(2.5);
    expect(zoomBy(v, 0.0001, 0, 0).zoom).toBe(0.04);
  });

  it('fits the whole map, centred', () => {
    const v = fitAll({ width: 9680, height: 2000 }, frame);
    expect(v.zoom).toBeCloseTo(0.1);
    expect(v.x).toBeCloseTo(16);
    expect(v.y).toBeCloseTo(300);
  });

  it('shows a stage, centres a screen, knows what is in view', () => {
    const v = showStage(box, frame);
    expect(v.x + box.x * v.zoom).toBeCloseTo(16);
    expect(inView(v, box, frame)).toBe(true);
    expect(inView(moveBy(v, -5000, 0), box, frame)).toBe(false);
    const c = centreOn(v, box, frame);
    expect(c.x + (box.x + box.width / 2) * c.zoom).toBeCloseTo(500);
  });
});
