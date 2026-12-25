import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Product } from '@/lib/data/types';
import type { ClientCoaching as Data, ClientSession } from '../api/booking';
import { ClientCoaching } from './ClientCoaching';
import { ClientSessionDetail } from './ClientSessionDetail';

vi.mock('../actions', () => ({ editCoachingAction: vi.fn(), bookingAction: vi.fn() }));

const NOW = new Date('2026-11-10T12:00:00Z');
const WED_9 = new Date('2026-11-11T08:00:00Z');
const product = { id: 'p1', slug: 'private-coaching', title: 'Private Coaching', subtitle: null } as Product;
const session = (over: Partial<ClientSession> = {}): ClientSession => ({
  id: 's1',
  productId: 'p1',
  spaceId: 'sp',
  clientId: 'me',
  title: 'Private Coaching',
  startsAt: WED_9,
  endsAt: new Date(WED_9.getTime() + 3_600_000),
  agenda: '',
  location: 'https://meet.example.test/a',
  status: 'scheduled',
  cancelledAt: null,
  createdAt: NOW,
  changeable: true,
  ...over,
});
const data = (over: Partial<Data> = {}): Data => ({
  product,
  program: { productId: 'p1', kind: 'one_on_one', sessionMinutes: 60, sessionsIncluded: 3, location: null },
  settings: { timeZone: 'Europe/Berlin', cancelCutoffHours: 24 },
  hasAccess: true,
  isEditor: false,
  upcoming: [],
  past: [],
  remaining: 3,
  slots: [WED_9],
  calendarDown: false,
  ...over,
});

describe('ClientCoaching', () => {
  it('offers a calendar of open days, then times, then a confirm step with the agenda', () => {
    render(<ClientCoaching data={data()} viewerZone="Europe/Berlin" />);
    expect(screen.getByText(/3 of 3 sessions left/)).toBeInTheDocument();
    expect(screen.getByRole('grid', { name: 'November 2026' })).toBeInTheDocument();
    // The first open day is chosen; days without times are not bookable.
    expect(screen.getByRole('button', { name: 'Wednesday, November 11, 1 open time' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Thursday, November 12, no open times' })).toHaveAttribute('aria-disabled', 'true');
    expect(screen.queryByRole('button', { name: 'Book' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '09:00' }));
    expect(screen.getByText('Wednesday, November 11 · 09:00 – 10:00')).toBeInTheDocument();
    expect(screen.getByLabelText('What would you like to work on? (optional)')).toBeInTheDocument();
    const form = screen.getByRole('button', { name: 'Book' }).closest('form')!;
    expect(new FormData(form).get('slot')).toBe(WED_9.toISOString());
    fireEvent.click(screen.getByRole('button', { name: 'Change time' }));
    expect(screen.getByRole('button', { name: '09:00' })).toBeInTheDocument();
    expect(screen.queryByText(/coach works in/)).toBeNull();
  });

  it('moves between days with the arrow keys', () => {
    const next = new Date(WED_9.getTime() + 86_400_000);
    render(<ClientCoaching data={data({ slots: [WED_9, next] })} viewerZone="Europe/Berlin" />);
    const wed = screen.getByRole('button', { name: /^Wednesday, November 11/ });
    wed.focus();
    fireEvent.keyDown(wed, { key: 'ArrowRight' });
    const thu = screen.getByRole('button', { name: /^Thursday, November 12/ });
    expect(thu).toHaveFocus();
    fireEvent.keyDown(thu, { key: 'Enter' });
    fireEvent.click(thu);
    expect(thu).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('heading', { name: 'Thursday, November 12' })).toBeInTheDocument();
  });

  it("shows slots and sessions in the client's zone, the coach's zone as secondary", () => {
    render(<ClientCoaching data={data({ upcoming: [session()] })} viewerZone="Asia/Tokyo" />);
    // 09:00 Berlin = 17:00 Tokyo; the posted value stays the UTC instant.
    fireEvent.click(screen.getByRole('button', { name: '17:00' }));
    const form = screen.getByRole('button', { name: 'Book' }).closest('form')!;
    expect(new FormData(form).get('slot')).toBe(WED_9.toISOString());
    expect(screen.getByText('Times in your time zone (Asia/Tokyo). The coach works in Europe/Berlin.')).toBeInTheDocument();
    expect(screen.getByText('Nov 11, 2026, 5:00 PM GMT+9 · Coach: Nov 11, 2026, 9:00 AM GMT+1')).toBeInTheDocument();
  });

  it('fails closed while the calendar is down, and shows non-holders the offer', () => {
    const { unmount } = render(<ClientCoaching data={data({ calendarDown: true, slots: [] })} viewerZone="Europe/Berlin" />);
    expect(screen.getByRole('status')).toHaveTextContent(/cannot be checked/);
    expect(screen.queryByRole('button', { name: 'Book' })).toBeNull();
    unmount();
    render(<ClientCoaching data={data({ hasAccess: false, remaining: 0, slots: [] })} viewerZone="Europe/Berlin" offer={<p>Buy it</p>} />);
    expect(screen.getByText('Buy it')).toBeInTheDocument();
    expect(screen.getByText(/minutes each\.$/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Book' })).toBeNull();
  });
});

describe('ClientSessionDetail', () => {
  const props = { product, coachZone: 'Europe/Berlin', viewerZone: 'Europe/Berlin', cutoffHours: 24, reschedule: { slots: [WED_9], calendarDown: false } };

  it('links join + calendar file and offers move/cancel while changeable', () => {
    render(<ClientSessionDetail {...props} session={session()} />);
    expect(screen.getByRole('link', { name: 'Join session' })).toHaveAttribute('href', 'https://meet.example.test/a');
    expect(screen.getByRole('link', { name: 'Add to calendar' })).toHaveAttribute('href', '/coaching/private-coaching/sessions/s1/session.ics');
    fireEvent.click(screen.getByRole('button', { name: '09:00' }));
    expect(screen.getByRole('button', { name: 'Move session' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancel session' })).toBeInTheDocument();
  });

  it("shows the time in the client's zone with the coach's below, and reschedule slots alike", () => {
    render(<ClientSessionDetail {...props} viewerZone="Asia/Tokyo" session={session()} />);
    expect(screen.getByText('Nov 11, 2026, 5:00 PM GMT+9 – Nov 11, 2026, 6:00 PM GMT+9')).toBeInTheDocument();
    expect(screen.getByText("Coach's time: Nov 11, 2026, 9:00 AM GMT+1 – Nov 11, 2026, 10:00 AM GMT+1")).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '17:00' })).toBeInTheDocument();
  });

  it('explains the cutoff once the session can no longer change', () => {
    render(<ClientSessionDetail {...props} session={session({ changeable: false })} />);
    expect(screen.queryByRole('button', { name: 'Cancel session' })).toBeNull();
    expect(screen.getByText(/until 24 hours before/)).toBeInTheDocument();
  });
});
