import { describe, expect, it, vi } from 'vitest';
import { everyRow, ROWS_PER_ANSWER } from './context';

const table = (size: number) =>
  vi.fn(async (from: number, to: number) => ({
    data: Array.from({ length: size }, (_, i) => i).slice(from, Math.min(to + 1, from + ROWS_PER_ANSWER)),
    error: null,
  }));

describe('everyRow: Supabase cuts an answer at 1000 rows without a word', () => {
  it('asks again until the last row', async () => {
    const page = table(ROWS_PER_ANSWER * 2 + 5);
    expect(await everyRow(page)).toHaveLength(ROWS_PER_ANSWER * 2 + 5);
    expect(page).toHaveBeenCalledTimes(3);
  });

  it('stops at the number wanted', async () => {
    const page = table(5000);
    expect(await everyRow(page, 1200)).toHaveLength(1200);
    expect(page.mock.calls).toEqual([[0, 999], [1000, 1199]]);
  });

  it('throws the mapped error', async () => {
    await expect(everyRow(async () => ({ data: null, error: { message: 'boom', code: 'XX000' } }))).rejects.toThrow('boom');
  });
});
