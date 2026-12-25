import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { monthGrid } from '@/lib/calendar/month';
import { MonthCalendar } from './MonthCalendar';

const item = { key: 'a', date: '2030-01-07', time: '18:00', title: 'Chapter 1', href: '/clubs/book/meetings/a' };
const show = (items: (typeof item)[]) =>
  render(<MonthCalendar month={monthGrid('2030-01')} items={items} today="2030-01-08" prevHref="?month=2029-12" nextHref="?month=2030-02" />);

describe('MonthCalendar', () => {
  it('puts each item on its date and links it by time and title', () => {
    show([item, { ...item, key: 'b', title: 'Film night', time: '20:00' }]);
    const table = screen.getByRole('table', { name: 'January 2030' });
    const cell = within(table).getByRole('link', { name: '18:00 Chapter 1' }).closest('td')!;
    expect(cell).toHaveTextContent(/^7/);
    expect(within(cell).getAllByRole('link')).toHaveLength(2);
  });

  it('marks today and links the months around', () => {
    show([]);
    expect(screen.getByRole('table').querySelector('[aria-current="date"]')).toHaveTextContent('8');
    expect(screen.getByRole('link', { name: 'Previous month' })).toHaveAttribute('href', expect.stringContaining('month=2029-12'));
    expect(screen.getByRole('link', { name: 'Next month' })).toHaveAttribute('href', expect.stringContaining('month=2030-02'));
    expect(screen.getByText('No dates this month')).toBeInTheDocument();
  });

  it('days link only when asked, named by their date', () => {
    const { unmount } = show([item]);
    expect(screen.queryByRole('link', { name: /January 9/ })).toBeNull();
    unmount();
    render(
      <MonthCalendar month={monthGrid('2030-01')} items={[item]} today="2030-01-08" prevHref="?p" nextHref="?n" day={{ label: 'Add meeting', href: (d) => `?add=${d}` }} />,
    );
    expect(screen.getByRole('link', { name: 'Add meeting, January 9, 2030' })).toHaveAttribute('href', expect.stringContaining('?add=2030-01-09'));
    expect(screen.getByRole('link', { name: '18:00 Chapter 1' })).toBeInTheDocument();
  });
});
