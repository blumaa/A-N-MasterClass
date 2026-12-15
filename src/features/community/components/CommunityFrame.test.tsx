import { render, screen } from '@testing-library/react';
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
      <CommunityFrame community={community} channels={[]} activeId="ch1" signedIn live={['post:p1']}>
        <p>body</p>
      </CommunityFrame>,
    );
    expect(vi.mocked(listenStale).mock.calls.map((c) => c[1])).toEqual(['community:c1', 'post:p1']);
  });

  it('signed out: listens to nothing', () => {
    vi.stubEnv('DATA_SOURCE', 'supabase');
    render(
      <CommunityFrame community={community} channels={[]} activeId="ch1" signedIn={false}>
        <p>body</p>
      </CommunityFrame>,
    );
    expect(vi.mocked(listenStale)).not.toHaveBeenCalled();
  });

  it('side nav holds channels only (G30: forum only)', () => {
    render(
      <CommunityFrame community={community} channels={[channel]} activeId="ch1" signedIn={false}>
        <p>body</p>
      </CommunityFrame>,
    );
    expect(screen.getAllByRole('link', { name: /Lounge/ }).length).toBeGreaterThan(0);
    for (const gone of ['Messages', 'Members', 'Challenges', 'Meetups', 'Leaderboard', 'Reports']) {
      expect(screen.queryByRole('link', { name: gone })).toBeNull();
    }
  });
});
