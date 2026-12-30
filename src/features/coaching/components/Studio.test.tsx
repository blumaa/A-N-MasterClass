import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { CoachingProgram, CoachSettings, Product } from '@/lib/data/types';
import { CoachingProductEditor, CoachingProducts } from './CoachingProducts';
import { CoachingSettings } from './CoachingSettings';
import { StudioSessionDetail } from './StudioSessionDetail';
import { StudioSessions } from './StudioSessions';
import { Availability } from './Availability';

vi.mock('next/navigation', () => ({ usePathname: () => '/studio/coaching' }));
vi.mock('../actions', () => ({ editCoachingAction: vi.fn(), bookingAction: vi.fn() }));
vi.mock('@/components/ImageUpload/actions', () => ({ requestImageUploadAction: vi.fn() }));

const product = (id: string, title: string): Product =>
  ({ id, title, slug: id, subtitle: null, status: 'published', kind: 'coaching', coverPath: null }) as unknown as Product;
const program = (productId: string, kind: CoachingProgram['kind']): CoachingProgram => ({
  productId,
  kind,
  sessionMinutes: 60,
  sessionsIncluded: 3,
  location: null,
});
const settings: CoachSettings = {
  spaceId: 's',
  timeZone: 'Europe/Berlin',
  bufferBeforeMin: 0,
  bufferAfterMin: 10,
  minNoticeMin: 1440,
  windowDays: 30,
  cancelCutoffHours: 24,
};
const imageSrc = (p: string) => p;

describe('CoachingProducts', () => {
  it('lists products with type, length and sessions', () => {
    render(<CoachingProducts products={[{ product: product('p1', 'Private Coaching'), program: program('p1', 'one_on_one') }]} />);
    const row = screen.getByRole('link', { name: /Private Coaching/ });
    expect(row).toHaveAttribute('href', '/studio/coaching/products/p1');
    expect(row).toHaveTextContent('1:1 · 1 hour · 3 sessions');
  });

  it('makes a new one from a title only', () => {
    render(<CoachingProducts products={[]} />);
    fireEvent.click(screen.getByRole('button', { name: 'New coaching product' }));
    expect(screen.getAllByRole('textbox')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Create coaching product' })).toBeInTheDocument();
  });

  it('shows an empty state when there are none', () => {
    render(<CoachingProducts products={[]} />);
    expect(screen.getByText('No coaching products yet')).toBeInTheDocument();
  });
});

describe('CoachingProductEditor', () => {
  it('edits the product, then the sessions with a type choice and preset lengths', () => {
    render(<CoachingProductEditor product={product('p1', 'Private Coaching')} program={program('p1', 'group')} imageSrc={imageSrc} />);
    expect(screen.getByRole('heading', { level: 2, name: 'Private Coaching' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Group/ })).toBeChecked();
    expect(screen.getByRole('radio', { name: /1:1/ })).not.toBeChecked();
    const length = screen.getByLabelText('Session length') as HTMLSelectElement;
    expect(length.value).toBe('60');
    expect(within(length).getByRole('option', { name: '1 hour 30 minutes' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /Save/ })).toHaveLength(2);
  });
});

describe('CoachingSettings', () => {
  it('offers presets in plain words, keeping a custom stored value', () => {
    render(<CoachingSettings settings={{ ...settings, windowDays: 45 }} calendar={null} />);
    expect((screen.getByLabelText('Minimum notice') as HTMLSelectElement).value).toBe('1440');
    expect(within(screen.getByLabelText('Minimum notice')).getByRole('option', { name: '1 day' })).toBeInTheDocument();
    expect((screen.getByLabelText('Booking window') as HTMLSelectElement).value).toBe('45');
    expect(within(screen.getByLabelText('Buffer after')).getByRole('option', { name: 'None' })).toBeInTheDocument();
  });

  it('shows the Google Calendar outcome and connect button when allowed', () => {
    const action = vi.fn();
    render(<CoachingSettings settings={settings} calendar={{ connection: null, outcome: 'connected', connect: action, disconnect: action }} />);
    expect(screen.getByRole('status')).toHaveTextContent('Google Calendar connected.');
    expect(screen.getByRole('button', { name: 'Connect Google Calendar' })).toBeInTheDocument();
  });
});

describe('StudioSessions', () => {
  it('lists upcoming sessions', () => {
    const s = { id: 'x', title: 'Private Coaching', clientName: 'Robin', startsAt: new Date('2026-12-10T09:00:00Z'), outOfSync: true };
    render(<StudioSessions upcoming={[s] as never} groups={[]} timeZone="UTC" />);
    expect(screen.getByRole('link', { name: /Private Coaching with Robin/ })).toHaveAttribute('href', '/studio/coaching/sessions/x');
    expect(screen.getByText('Not synced')).toBeInTheDocument();
  });

  it('says when there are none', () => {
    render(<StudioSessions upcoming={[]} groups={[]} timeZone="UTC" />);
    expect(screen.getByText('No upcoming sessions')).toBeInTheDocument();
  });
});

describe('new group session', () => {
  it('picks a group product and a preset length; times are in the coach zone', () => {
    render(<StudioSessions upcoming={[]} groups={[product('g', 'Circle')]} timeZone="Europe/Berlin" />);
    fireEvent.click(screen.getByRole('button', { name: 'New group session' }));
    expect(screen.getByLabelText('Product')).toHaveValue('g');
    expect(screen.getByLabelText('Length')).toHaveValue('60');
    expect(screen.getByText(/Europe\/Berlin/)).toBeInTheDocument();
  });

  it('is not there without a group product', () => {
    render(<StudioSessions upcoming={[]} groups={[]} timeZone="UTC" />);
    expect(screen.queryByRole('button', { name: 'New group session' })).toBeNull();
  });
});

describe('StudioSessionDetail', () => {
  const session = { id: 'x', title: 'Circle', clientName: null, status: 'scheduled', startsAt: new Date('2026-12-10T09:00:00Z'), endsAt: new Date('2026-12-10T10:00:00Z') };
  const show = (status: string) =>
    render(<StudioSessionDetail data={{ session: { ...session, status }, product: product('g', 'Circles'), note: '' } as never} timeZone="UTC" />);

  it('keeps cancel in the menu and asks first', async () => {
    show('scheduled');
    fireEvent.click(screen.getByRole('button', { name: 'More for Circle' }));
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Cancel session' }));
    expect(await screen.findByText('Cancel this session?')).toBeInTheDocument();
  });

  it('cancelled: nothing left to cancel', () => {
    show('cancelled');
    expect(screen.queryByRole('button', { name: 'More for Circle' })).toBeNull();
  });
});

describe('Availability', () => {
  it('shows the week editor and date overrides in plain words', () => {
    render(
      <Availability
        rules={[]}
        defaultHours={false}
        timeZone="UTC"
        overrides={[
          { id: 'o1', spaceId: 's', date: '2026-12-24', startMinute: null, endMinute: null },
          { id: 'o2', spaceId: 's', date: '2026-12-27', startMinute: 600, endMinute: 720 },
        ]}
      />,
    );
    expect(screen.getByRole('list', { name: 'Weekly hours' })).toBeInTheDocument();
    const dates = screen.getByRole('list', { name: 'Date overrides' });
    expect(dates).toHaveTextContent('Thursday, December 24, 2026');
    expect(dates).toHaveTextContent('Unavailable');
    expect(dates).toHaveTextContent('10:00 – 12:00');
  });
});
