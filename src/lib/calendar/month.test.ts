import { describe, expect, it } from 'vitest';
import { localDate, monthGrid, monthParam, monthWindow, shiftMonth } from './month';

const NOW = new Date('2026-12-31T23:30:00Z');

describe('monthGrid', () => {
  it('starts on Monday and pads both ends', () => {
    const m = monthGrid('2027-01');
    expect(m).toMatchObject({ key: '2027-01', label: 'January 2027' });
    expect(m.weeks).toHaveLength(5);
    expect(m.weeks[0]).toEqual([null, null, null, null, '2027-01-01', '2027-01-02', '2027-01-03']);
    expect(m.weeks[4]!.at(-1)).toBe('2027-01-31');
  });

  it('knows leap years', () => {
    expect(monthGrid('2028-02').weeks.flat().filter(Boolean)).toHaveLength(29);
  });
});

describe('month keys', () => {
  it('shifts over a year end', () => {
    expect([shiftMonth('2026-12', 1), shiftMonth('2027-01', -1), shiftMonth('2027-01', 14)]).toEqual(['2027-01', '2026-12', '2028-03']);
  });

  it('reads ?month=, else this month in the zone', () => {
    expect(monthParam('2027-05', NOW, 'UTC')).toBe('2027-05');
    for (const bad of [undefined, '', '2027-13', '2027-5', '9999-01', ['2027-05']]) expect(monthParam(bad, NOW, 'UTC')).toBe('2026-12');
    expect(monthParam(undefined, NOW, 'Europe/Berlin')).toBe('2027-01');
  });

  it('gives local dates and month windows in a zone, across DST', () => {
    expect(localDate(NOW, 'Europe/Berlin')).toBe('2027-01-01');
    expect(monthWindow('2027-03', 'Europe/Berlin')).toEqual({ from: new Date('2027-02-28T23:00Z'), to: new Date('2027-03-31T22:00Z') });
  });
});
