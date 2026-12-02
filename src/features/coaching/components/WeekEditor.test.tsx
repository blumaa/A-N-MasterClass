import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { OverrideForm } from './OverrideForm';
import { WeekEditor } from './WeekEditor';

vi.mock('../actions', () => ({ editCoachingAction: vi.fn(), bookingAction: vi.fn() }));

const rule = (weekday: number, startMinute: number, endMinute: number) => ({ id: `r${weekday}${startMinute}`, spaceId: 's', weekday, startMinute, endMinute });
const posted = () => {
  const data = new FormData(screen.getByRole('button', { name: 'Save hours' }).closest('form')!);
  const [days, starts, ends] = ['weekday', 'start', 'end'].map((k) => data.getAll(k));
  return days.map((d, i) => `${d} ${starts[i]}-${ends[i]}`);
};

describe('WeekEditor', () => {
  it('shows each day Monday first with a switch, and posts every range', () => {
    render(<WeekEditor rules={[rule(1, 540, 720), rule(1, 780, 1020), rule(3, 600, 660)]} defaultHours={false} timeZone="Europe/Berlin" />);
    expect(screen.getAllByRole('switch').map((s) => s.getAttribute('aria-label'))).toEqual([
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
      'Sunday',
    ]);
    expect(screen.getByRole('switch', { name: 'Monday' })).toBeChecked();
    expect(screen.getByRole('switch', { name: 'Tuesday' })).not.toBeChecked();
    expect(screen.getAllByText('Unavailable')).toHaveLength(5);
    expect(posted()).toEqual(['1 540-720', '1 780-1020', '3 600-660']);
  });

  it('turns a day on at 9 to 5, adds and removes ranges', () => {
    render(<WeekEditor rules={[rule(1, 540, 720)]} defaultHours={false} timeZone="UTC" />);
    fireEvent.click(screen.getByRole('switch', { name: 'Saturday' }));
    expect(posted()).toEqual(['1 540-720', '6 540-1020']);
    fireEvent.click(screen.getByRole('button', { name: 'Add hours on Monday' }));
    expect(posted()).toEqual(['1 540-720', '1 780-840', '6 540-1020']);
    fireEvent.click(screen.getByRole('button', { name: 'Remove Monday 09:00 – 12:00' }));
    expect(posted()).toEqual(['1 780-840', '6 540-1020']);
    fireEvent.click(screen.getByRole('switch', { name: 'Monday' }));
    expect(posted()).toEqual(['6 540-1020']);
  });

  it('flags overlapping or reversed times before saving', () => {
    render(<WeekEditor rules={[rule(2, 540, 720)]} defaultHours={false} timeZone="UTC" />);
    fireEvent.change(screen.getByLabelText('Tuesday ends'), { target: { value: '480' } });
    expect(screen.getByRole('alert')).toHaveTextContent('Tuesday: end must be after start.');
  });

  it('starts from weekdays 9 to 5 while the coach uses the default hours', () => {
    render(<WeekEditor rules={[]} defaultHours timeZone="UTC" />);
    expect(posted()).toEqual(['1 540-1020', '2 540-1020', '3 540-1020', '4 540-1020', '5 540-1020']);
    expect(screen.getByText(/Clients see these default hours until you save/)).toBeInTheDocument();
  });
});

describe('OverrideForm', () => {
  it('blocks the whole day by default; hours show when the day is not blocked', () => {
    render(<OverrideForm />);
    expect(screen.getByRole('switch', { name: 'Unavailable all day' })).toBeChecked();
    expect(screen.queryByLabelText('From')).toBeNull();
    fireEvent.click(screen.getByRole('switch', { name: 'Unavailable all day' }));
    expect(screen.getByLabelText('From')).toBeInTheDocument();
    expect(screen.getByLabelText('To')).toBeInTheDocument();
  });
});
