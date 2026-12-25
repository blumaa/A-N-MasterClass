// Row helpers shared by the fake repo parts.
export type Positioned = { id: string; position: number };

export const byPosition = <T extends { position: number }>(rows: T[]): T[] => rows.toSorted((a, b) => a.position - b.position);
export const nextPosition = (rows: readonly { position: number }[]): number =>
  rows.reduce((max, r) => Math.max(max, r.position + 1), 0);

export function must<T>(row: T | undefined, what: string): T {
  if (!row) throw new Error(`${what} not found`);
  return row;
}
