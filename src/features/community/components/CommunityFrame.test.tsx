import { render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { listenStale } from '@/lib/realtime/privateChannel';
import type { Channel, Product } from '@/lib/data/types';
import { CommunityFrame } from './CommunityFrame';

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }), usePathname: () => '/' }));
vi.mock('@/lib/realtime/browserClient', () => ({ browserClient: () => 'client' }));
vi.mock('@/lib/realtime/privateChannel', () => ({ listenStale: vi.fn(() => () => {}) }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.mocked(listenStale).mockClear();
});

const community = { id: 'c1', slug: 'circle', title: 'Circle' } as Product;
const channel = { id: 'ch1', title: 'Lounge', kind: 'feed', privacy: 'public', readOnly: false } as Channel;

describe('CommunityFrame', () => {
  it('signed in: listens on the community and the page topics in one set', () => {
    vi.stubEnv('DATA_SOURCE', 'supabase');
    render(
      <CommunityFrame community={community} sections={[]} activeId="ch1" signedIn live={['post:p1']}>
        <p>body</p>
      </CommunityFrame>,
    );
    expect(vi.mocked(listenStale).mock.calls.map((c) => c[1])).toEqual(['community:c1', 'post:p1']);
  });

  it('signed out: listens to nothing', () => {
    vi.stubEnv('DATA_SOURCE', 'supabase');
    render(
      <CommunityFrame community={community} sections={[]} activeId="ch1" signedIn={false}>
        <p>body</p>
      </CommunityFrame>,
    );
    expect(vi.mocked(listenStale)).not.toHaveBeenCalled();
  });

  it('says Community on every page of it', () => {
    render(
      <CommunityFrame community={community} sections={[]} activeId="ch1" signedIn={false}>
        <p>body</p>
      </CommunityFrame>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Community' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Groups' })).toBeInTheDocument();
  });

  it('side nav holds channels only (G30: forum only)', () => {
    render(
      <CommunityFrame community={community} sections={[{ id: 'g', label: null, channels: [channel] }]} activeId="ch1" signedIn={false}>
        <p>body</p>
      </CommunityFrame>,
    );
    expect(screen.getAllByRole('link', { name: /Lounge/ }).length).toBeGreaterThan(0);
    for (const gone of ['Messages', 'Members', 'Challenges', 'Meetups', 'Leaderboard', 'Reports']) {
      expect(screen.queryByRole('link', { name: gone })).toBeNull();
    }
  });

  it('a title used in two sections says which space it belongs to', () => {
    render(
      <CommunityFrame
        community={community}
        sections={[
          { id: 'g', label: 'Public', channels: [{ ...channel, title: 'General' }] },
          { id: 'h', label: 'Fiddle', channels: [{ ...channel, id: 'ch2', title: 'General' }, { ...channel, id: 'ch3', title: 'Porch' }] },
        ]}
        activeId="ch1"
        signedIn={false}
      >
        <p>body</p>
      </CommunityFrame>,
    );
    const names = (group: string) => within(screen.getAllByRole('group', { name: group })[0]!).getAllByRole('link').map((l) => l.textContent);
    expect(names('Public')).toEqual(['General · Public']);
    expect(names('Fiddle')).toEqual(['General · Fiddle', 'Porch']);
  });

  it('one named group per section (G31)', () => {
    const porch = { ...channel, id: 'ch2', title: 'Porch' };
    render(
      <CommunityFrame
        community={community}
        sections={[
          { id: 'g', label: 'Public', channels: [channel] },
          { id: 'h', label: 'Fiddle', channels: [porch] },
        ]}
        activeId="ch2"
        signedIn={false}
      >
        <p>body</p>
      </CommunityFrame>,
    );
    const fiddle = within(screen.getAllByRole('group', { name: 'Fiddle' })[0]!);
    expect(fiddle.getByRole('link', { name: 'Porch' })).toHaveAttribute('aria-current', 'page');
    expect(fiddle.queryByRole('link', { name: 'Lounge' })).toBeNull();
    expect(screen.getAllByRole('group', { name: 'Public' }).length).toBeGreaterThan(0);
  });
});
