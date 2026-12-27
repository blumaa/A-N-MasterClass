'use client';
// Mouse, trackpad and touch on the map: drag moves, wheel moves, pinch or ctrl + wheel zooms.
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { moveBy, zoomBy, type Size, type View } from './mapView';

/** Pixels a press may wander and still count as a tap. */
const TAP_SLOP = 6;
const WHEEL_ZOOM = 0.01;

type Point = { x: number; y: number };
const between = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y) || 1;

export function usePanZoom(frame: RefObject<HTMLElement | null>, first: (size: Size) => View) {
  const [size, setSize] = useState<Size>({ width: 0, height: 0 });
  const [view, setView] = useState<View>({ x: 0, y: 0, zoom: 1 });
  const travelled = useRef(0);
  const start = useRef(first);

  useEffect(() => {
    const el = frame.current!;
    const measure = (): Size => ({ width: el.clientWidth, height: el.clientHeight });
    setView(start.current(measure()));
    const resize = new ResizeObserver(() => setSize(measure()));
    resize.observe(el);

    const at = (e: MouseEvent): Point => {
      const box = el.getBoundingClientRect();
      return { x: e.clientX - box.left, y: e.clientY - box.top };
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const p = at(e);
      const sideways = e.shiftKey && !e.deltaX;
      if (e.ctrlKey || e.metaKey) setView((v) => zoomBy(v, Math.exp(-e.deltaY * WHEEL_ZOOM), p.x, p.y));
      else setView((v) => moveBy(v, -(sideways ? e.deltaY : e.deltaX), sideways ? 0 : -e.deltaY));
    };

    const fingers = new Map<number, Point>();
    const down = (e: PointerEvent) => {
      if (e.button) return;
      if (!fingers.size) travelled.current = 0;
      fingers.set(e.pointerId, at(e));
    };
    const move = (e: PointerEvent) => {
      const was = fingers.get(e.pointerId);
      if (!was) return;
      const now = at(e);
      const other = [...fingers].find(([id]) => id !== e.pointerId)?.[1];
      travelled.current += between(was, now);
      if (other) setView((v) => zoomBy(v, between(now, other) / between(was, other), (now.x + other.x) / 2, (now.y + other.y) / 2));
      else if (travelled.current > TAP_SLOP) setView((v) => moveBy(v, now.x - was.x, now.y - was.y));
      fingers.set(e.pointerId, now);
    };
    const up = (e: PointerEvent) => fingers.delete(e.pointerId);

    // Moves and releases outside the map still count: the drag started on it.
    const off = new AbortController();
    const { signal } = off;
    el.addEventListener('wheel', wheel, { passive: false, signal });
    el.addEventListener('pointerdown', down, { signal });
    window.addEventListener('pointermove', move, { signal });
    window.addEventListener('pointerup', up, { signal });
    window.addEventListener('pointercancel', up, { signal });
    return () => {
      off.abort();
      resize.disconnect();
    };
  }, [frame]);

  /** False after a drag: letting go over a screen must not open it. */
  const wasTap = useCallback(() => travelled.current <= TAP_SLOP, []);
  return { view, setView, size, wasTap };
}
