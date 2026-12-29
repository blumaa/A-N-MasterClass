// A held program as Home shows it, and which one goes first.
export type HomeProgram = {
  id: string;
  title: string;
  /** Name of its space. */
  space: string;
  coverSrc: string | null;
  completed: number;
  total: number;
  percent: number;
  state: 'new' | 'started' | 'finished';
  /** Next step, or the program page. */
  href: string;
};

/** Started first, then not begun, then finished; the given order inside each. */
export const programToGoOn = (programs: readonly HomeProgram[]): HomeProgram | undefined =>
  (['started', 'new', 'finished'] as const).map((state) => programs.find((p) => p.state === state)).find(Boolean);
