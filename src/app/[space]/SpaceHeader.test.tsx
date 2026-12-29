import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SpaceHeader } from './SpaceHeader';

vi.mock('@/features/community/actions', () => ({ markAllReadAction: vi.fn(async () => null) }));

const site = [
  { label: 'Course', href: '/checkout/first' },
  { label: 'About', href: '/about' },
];
const member = {
  displayName: 'Ada Lovelace',
  avatarSrc: null,
  unread: 2,
  links: [
    { label: 'Home', href: '/home' },
    { label: 'Settings', href: '/settings' },
  ],
};
const signOut = <button type="submit">Sign out</button>;

const path = vi.hoisted(() => ({ now: '/' }));
vi.mock('next/navigation', () => ({ usePathname: () => path.now }));

describe('SpaceHeader', () => {
  it('marks the link of the page the reader is on, also deeper inside', () => {
    path.now = '/about/team';
    render(<SpaceHeader brand={{ name: 'Fiddle' }} brandHref="/" site={site} account={member} signInHref={null} signOut={signOut} />);
    const nav = within(screen.getByRole('navigation', { name: 'Main' }));
    expect(nav.getByRole('link', { name: 'About' })).toHaveAttribute('aria-current', 'page');
    expect(nav.getByRole('link', { name: 'Course' })).not.toHaveAttribute('aria-current');
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    expect(within(screen.getByRole('dialog', { name: 'Menu' })).getByRole('link', { name: 'About' })).toHaveAttribute('aria-current', 'page');
    path.now = '/';
  });

  it('keeps the look of its own site, also inside a space with another', () => {
    render(<SpaceHeader brand={{ name: 'Fiddle' }} brandHref="/front" look={{ id: 'poster', vars: { '--look-head-bg': '#123456' } }} site={site} account={null} signInHref={null} signOut={null} />);
    const bar = screen.getByRole('banner');
    expect(bar).toHaveAttribute('data-look', 'poster');
    expect(bar.style.getPropertyValue('--look-head-bg')).toBe('#123456');
    expect(screen.getByRole('link', { name: 'Fiddle' })).toHaveAttribute('href', '/front');
  });

  it('shows the space name and the site links', () => {
    render(<SpaceHeader brand={{ name: 'Fiddle' }} brandHref="/" site={site} account={null} signInHref="/login" signOut={null} />);
    expect(screen.getByRole('link', { name: 'Fiddle' })).toHaveAttribute('href', '/');
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(within(nav).getByRole('link', { name: 'About' })).toHaveAttribute('href', '/about');
  });

  it('offers sign in to a visitor', () => {
    render(<SpaceHeader brand={{ name: 'Fiddle' }} brandHref="/" site={site} account={null} signInHref="/login" signOut={null} />);
    expect(screen.getAllByRole('link', { name: 'Sign in' })[0]).toHaveAttribute('href', '/login');
    expect(screen.queryByRole('button', { name: /Ada/ })).not.toBeInTheDocument();
  });

  it('shows the member photo on the account button', () => {
    render(<SpaceHeader brand={{ name: 'Fiddle' }} brandHref="/" site={site} account={{ ...member, avatarSrc: '/ada.png' }} signInHref={null} signOut={signOut} />);
    const button = screen.getByRole('button', { name: 'Account: Ada Lovelace' });
    expect(button.querySelector('img')).toHaveAttribute('src', '/ada.png');
  });

  it('opens the account panel with the member links and sign out', () => {
    render(<SpaceHeader brand={{ name: 'Fiddle' }} brandHref="/" site={site} account={member} signInHref={null} signOut={signOut} />);
    fireEvent.click(screen.getByRole('button', { name: 'Account: Ada Lovelace' }));
    const panel = screen.getByRole('dialog', { name: 'Account' });
    expect(within(panel).getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/home');
    expect(within(panel).getByRole('button', { name: 'Sign out' })).toBeInTheDocument();
  });

  it('opens a phone menu with site and account links', () => {
    render(<SpaceHeader brand={{ name: 'Fiddle' }} brandHref="/" site={site} account={member} signInHref={null} signOut={signOut} />);
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    const sheet = screen.getByRole('dialog', { name: 'Menu' });
    expect(within(sheet).getByRole('link', { name: 'About' })).toBeInTheDocument();
    expect(within(sheet).getByRole('link', { name: 'Home' })).toBeInTheDocument();
  });

  it('shows a notification bell with the unread count', () => {
    render(<SpaceHeader brand={{ name: 'Fiddle' }} brandHref="/" site={site} account={member} signInHref={null} signOut={signOut} />);
    expect(screen.getByRole('button', { name: 'Notifications, 2 unread' })).toHaveAttribute('aria-expanded', 'false');
  });

  it('names the bell without a count when all is read', () => {
    render(<SpaceHeader brand={{ name: 'Fiddle' }} brandHref="/" site={site} account={{ ...member, unread: 0 }} signInHref={null} signOut={signOut} />);
    expect(screen.getByRole('button', { name: 'Notifications' })).toBeInTheDocument();
  });

  it('lists a link once in the phone menu when site and account share it', () => {
    const withHome = [...site, { label: 'Home', href: '/home' }];
    render(<SpaceHeader brand={{ name: 'Fiddle' }} brandHref="/" site={withHome} account={member} signInHref={null} signOut={signOut} />);
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    const sheet = screen.getByRole('dialog', { name: 'Menu' });
    expect(within(sheet).getAllByRole('link', { name: 'Home' })).toHaveLength(1);
  });

  it('shows the logo in place of the name, still linking home', () => {
    render(<SpaceHeader brand={{ name: 'Fiddle', logoSrc: '/logo.png' }} brandHref="/" site={site} account={null} signInHref="/login" signOut={null} />);
    const home = screen.getByRole('link', { name: 'Fiddle' });
    expect(home).toHaveAttribute('href', '/');
    expect(within(home).getByRole('img', { name: 'Fiddle' })).toBeInTheDocument();
  });

  it('header "both": logo and name side by side, one accessible name', () => {
    render(<SpaceHeader brand={{ name: 'Fiddle', logoSrc: '/logo.png', headerDisplay: 'both' }} brandHref="/" site={site} account={null} signInHref="/login" signOut={null} />);
    const home = screen.getByRole('link', { name: 'Fiddle' });
    expect(home.querySelector('img')).toHaveAttribute('alt', '');
    expect(home).toHaveTextContent('Fiddle');
  });

  it('header "title": name only, even with a logo', () => {
    render(<SpaceHeader brand={{ name: 'Fiddle', logoSrc: '/logo.png', headerDisplay: 'title' }} brandHref="/" site={site} account={null} signInHref="/login" signOut={null} />);
    const home = screen.getByRole('link', { name: 'Fiddle' });
    expect(home.querySelector('img')).toBeNull();
  });

  it('shows the logo while the space is hidden', () => {
    render(<SpaceHeader brand={{ name: 'Fiddle', logoSrc: '/logo.png' }} brandHref="/" site={null} account={null} signInHref="/login" signOut={null} />);
    expect(screen.getByRole('img', { name: 'Fiddle' })).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('shows only the name while the space is hidden', () => {
    render(<SpaceHeader brand={{ name: 'Fiddle' }} brandHref="/" site={null} account={null} signInHref="/login" signOut={null} />);
    expect(screen.getByText('Fiddle')).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('envelope: messages with the unread count (G30), only with DMs on', () => {
    const { rerender } = render(
      <SpaceHeader brand={{ name: 'Fiddle' }} brandHref="/" site={site} account={{ ...member, messages: { unread: 3 } }} signInHref={null} signOut={signOut} />,
    );
    expect(screen.getByRole('link', { name: 'Messages, 3 unread' })).toHaveAttribute('href', '/messages');
    rerender(<SpaceHeader brand={{ name: 'Fiddle' }} brandHref="/" site={site} account={{ ...member, messages: { unread: 0 } }} signInHref={null} signOut={signOut} />);
    expect(screen.getByRole('link', { name: 'Messages' })).toHaveAttribute('href', '/messages');
    rerender(<SpaceHeader brand={{ name: 'Fiddle' }} brandHref="/" site={site} account={member} signInHref={null} signOut={signOut} />);
    expect(screen.queryByRole('link', { name: /^Messages/ })).toBeNull();
  });

  it('platform admin: the view-as switch sits in the account panel and the phone menu, before sign out (G30)', () => {
    const viewAs = <button type="submit">View as member</button>;
    render(<SpaceHeader brand={{ name: 'Fiddle' }} brandHref="/" site={site} account={member} signInHref={null} signOut={signOut} viewAs={viewAs} />);
    fireEvent.click(screen.getByRole('button', { name: 'Account: Ada Lovelace' }));
    const panel = screen.getByRole('dialog', { name: 'Account' });
    const [view, out] = within(panel).getAllByRole('button', { name: /View as member|Sign out/ });
    expect([view?.textContent, out?.textContent]).toEqual(['View as member', 'Sign out']);
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    expect(within(screen.getByRole('dialog', { name: 'Menu' })).getByRole('button', { name: 'View as member' })).toBeInTheDocument();
  });
});
