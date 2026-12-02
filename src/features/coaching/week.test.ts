import { describe, expect, it } from 'vitest';
import { nextRange, weekOf, weekProblem } from './week';

const rule = (weekday: number, start: number, end: number) => ({ weekday, startMinute: start, endMinute: end });

describe('weekOf', () => {
  it('lists Monday to Sunday with sorted ranges per day', () => {
    const week = weekOf([rule(1, 780, 1020), rule(1, 540, 720), rule(0, 600, 660)]);
    expect(week.map((d) => d.weekday)).toEqual([1, 2, 3, 4, 5, 6, 0]);
    expect(week[0]!.ranges).toEqual([
      { start: 540, end: 720 },
      { start: 780, end: 1020 },
    ]);
    expect(week[1]!.ranges).toEqual([]);
    expect(week[6]!.ranges).toEqual([{ start: 600, end: 660 }]);
  });
});

describe('nextRange', () => {
  it('starts 9 to 5 on an empty day', () => {
    expect(nextRange([])).toEqual({ start: 540, end: 1020 });
  });

  it('adds an hour-long range one hour after the last', () => {
    expect(nextRange([{ start: 540, end: 720 }])).toEqual({ start: 780, end: 840 });
  });

  it('fits the rest of the day, or none when the day is full', () => {
    expect(nextRange([{ start: 540, end: 1380 }])).toEqual({ start: 1395, end: 1440 });
    expect(nextRange([{ start: 540, end: 1440 }])).toBeNull();
  });
});

describe('weekProblem', () => {
  it('accepts separate ranges and an empty week', () => {
    expect(weekProblem([rule(1, 540, 720), rule(1, 780, 1020), rule(2, 540, 1020)])).toBeNull();
    expect(weekProblem([])).toBeNull();
  });

  it('refuses an end before the start, and overlaps on one day', () => {
    expect(weekProblem([rule(1, 720, 540)])).toBe('Monday: end must be after start.');
    expect(weekProblem([rule(3, 540, 720), rule(3, 700, 800)])).toBe('Wednesday: times overlap.');
  });
});
