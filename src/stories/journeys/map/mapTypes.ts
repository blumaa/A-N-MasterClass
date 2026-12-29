export type Who = 'visitor' | 'member' | 'admin' | 'platform owner';
export const WHO: readonly Who[] = ['visitor', 'member', 'admin', 'platform owner'];

/** A screen on the map: `story` = id of the screen story it shows. */
export type MapState = { id: string; story: string; title: string; who: readonly Who[] };
export type MapScreen = MapState & { states?: readonly MapState[] };
export type MapStage = { id: string; title: string; screens: readonly MapScreen[] };
/** `tap`: what takes you there. listOnly: named beside the open screen, no arrow drawn. */
export type MapLink = { from: string; to: string; tap: string; listOnly?: boolean };
/** Stages side by side, all screens the same size on the map. `device` = width the page is laid out for. */
export type MapBand = { stages: readonly MapStage[]; width: number; height: number; device: number };
export type MapPlan = { title: string; text: string };
export type MapData = { bands: readonly MapBand[]; links: readonly MapLink[]; plans: readonly MapPlan[] };
