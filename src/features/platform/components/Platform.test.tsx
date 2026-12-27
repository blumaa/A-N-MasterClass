import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Profile } from '@/lib/data/types';
import type { PlatformPerson, PlatformPersonRow } from '../api/people';
import type { PlatformSpaceDetail } from '../api/spaces';
import { AddPersonDialog } from './AddPersonDialog';
import { CreatorSpaces, NewOwnSpaceForm } from './CreatorSpaces';
import { NewSpaceForm } from './NewSpaceForm';
import { PeopleTable } from './PeopleTable';
import { PersonDetail } from './PersonDetail';
import { LinkResult } from './SignInLink';
import { SpaceDetail } from './SpaceDetail';
import { SpacesTable } from './SpacesTable';

const actions = vi.hoisted(() => ({
  platformAction: vi.fn(),
  platformLinkAction: vi.fn(),
  platformCreateOwnAction: vi.fn(),
}));
vi.mock('../actions', () => actions);
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

const ORGANIZATIONS = [{ id: 'org', name: 'Folk' }];
const SPACE = { id: 's1', organizationId: 'org', slug: 'fiddle', name: 'Old-Time Fiddle', status: 'draft', locale: 'en', isTest: true, libraryOn: false } as const;
const profile = (id: string, email: string): Profile => ({ id, email, isPlatformAdmin: false, isCreator: true });
const NEEDS_LINK = { kind: 'needs_link' } as const;

describe('spaces list', () => {
  it('shows each space with owner, address, status and test flag, linked to its page', () => {
    render(<SpacesTable spaces={[{ space: SPACE, address: 'https://fiddle.vercel.app', owners: ['ana@example.com'] }]} />);
    const row = screen.getByRole('row', { name: /Old-Time Fiddle/ });
    expect(within(row).getByRole('link', { name: 'Old-Time Fiddle' })).toHaveAttribute('href', '/admin/spaces/fiddle');
    expect(within(row).getByText('ana@example.com')).toBeInTheDocument();
    expect(within(row).getByText('fiddle.vercel.app')).toBeInTheDocument();
    expect(within(row).getByText('Draft')).toBeInTheDocument();
    expect(within(row).getByText('Test')).toBeInTheDocument();
  });

  it('flags a space with no web address', () => {
    render(<SpacesTable spaces={[{ space: SPACE, address: null, owners: [] }]} />);
    expect(within(screen.getByRole('row', { name: /Old-Time Fiddle/ })).getByText('Needs domain')).toBeInTheDocument();
  });
});

describe('sign-in link result', () => {
  it('shows the link to copy', () => {
    render(<LinkResult state={{ url: 'https://x.test/claim/abc' }} />);
    expect(screen.getByLabelText('Sign-in link')).toHaveValue('https://x.test/claim/abc');
    expect(screen.getByText(/Older sign-in links for them stop working/)).toBeInTheDocument();
  });

  it('explains why there is no link without a web address', () => {
    render(<LinkResult state={{ slug: 'fiddle', url: null }} />);
    expect(screen.queryByLabelText('Sign-in link')).toBeNull();
    expect(screen.getByRole('alert')).toHaveTextContent(/no web address yet/);
  });
});

describe('space page', () => {
  const detail: PlatformSpaceDetail = {
    space: SPACE,
    address: 'https://fiddle.example.com',
    domains: [
      { host: 'fiddle.example.com', spaceId: 's1', isPrimary: true },
      { host: 'old.example.com', spaceId: 's1', isPrimary: false },
    ],
    owners: [{ profileId: 'u1', email: 'ana@example.com', displayName: 'Ana', status: NEEDS_LINK }],
  };

  it('shows owners with sign-in status and a copy-link button', () => {
    render(<SpaceDetail detail={detail} />);
    const owner = screen.getByRole('listitem', { name: 'ana@example.com' });
    expect(within(owner).getByText('Not signed in yet')).toBeInTheDocument();
    expect(within(owner).getByRole('button', { name: 'Copy sign-in link' })).toBeInTheDocument();
  });

  it('copies a fresh owner link in a dialog', async () => {
    actions.platformLinkAction.mockResolvedValue({ slug: 'fiddle', url: 'https://fiddle.example.com/claim/t1' });
    render(<SpaceDetail detail={detail} />);
    fireEvent.click(screen.getByRole('button', { name: 'Copy sign-in link' }));
    const dialog = await screen.findByRole('dialog', { name: 'Sign-in link for ana@example.com' });
    expect(within(dialog).getByLabelText('Sign-in link')).toHaveValue('https://fiddle.example.com/claim/t1');
    const form = actions.platformLinkAction.mock.calls[0]?.[1] as FormData;
    expect(Object.fromEntries(form)).toEqual({ op: 'ownerLink', slug: 'fiddle', profileId: 'u1' });
  });

  it('lets the admin make a domain primary or remove it, and add one', () => {
    render(<SpaceDetail detail={detail} />);
    const primary = screen.getByRole('listitem', { name: 'fiddle.example.com' });
    expect(within(primary).getByText('Primary')).toBeInTheDocument();
    expect(within(primary).queryByRole('button', { name: 'Make primary' })).toBeNull();
    const extra = screen.getByRole('listitem', { name: 'old.example.com' });
    expect(within(extra).getByRole('button', { name: 'Make primary' })).toBeInTheDocument();
    expect(within(extra).getByRole('button', { name: 'Remove' })).toBeInTheDocument();
    expect(screen.getByLabelText('Domain')).toBeRequired();
    expect(screen.getByRole('combobox', { name: 'Status' })).toHaveValue('draft');
    const studio = screen.getByRole('link', { name: /^Open Studio/ });
    expect(studio).toHaveAttribute('href', '/open-studio/fiddle');
    expect(studio).toHaveAttribute('target', '_blank');
    expect(screen.getByRole('link', { name: /^fiddle\.example\.com/ })).toHaveAttribute('target', '_blank');
  });

  it('without a web address: says so and offers no owner link', () => {
    render(<SpaceDetail detail={{ ...detail, address: null, domains: [] }} />);
    expect(screen.getByText(/No web address yet/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Copy sign-in link' })).toBeNull();
    expect(screen.queryByRole('link', { name: /^Open Studio/ })).toBeNull();
    expect(screen.getByRole('combobox', { name: 'Use as' })).toHaveValue('true');
  });
});

describe('new space (super admin)', () => {
  it('ends with next steps and the owner link', async () => {
    actions.platformLinkAction.mockResolvedValue({ slug: 'banjo', url: null });
    render(<NewSpaceForm organizations={ORGANIZATIONS} />);
    fireEvent.change(screen.getByLabelText('Space name'), { target: { value: 'Banjo' } });
    fireEvent.change(screen.getByLabelText('Owner email'), { target: { value: 'bo@example.com' } });
    fireEvent.change(screen.getByLabelText('Owner name'), { target: { value: 'Bo' } });
    fireEvent.submit(screen.getByRole('form', { name: 'New space' }));
    expect(await screen.findByRole('heading', { name: 'Space created' })).toBeInTheDocument();
    expect((actions.platformLinkAction.mock.lastCall?.[1] as FormData).get('organizationId')).toBe('org');
    expect(screen.getByText(/Connect a domain on the space page/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open space page' })).toHaveAttribute('href', '/admin/spaces/banjo');
    fireEvent.click(screen.getByRole('button', { name: 'Create another space' }));
    expect(screen.getByLabelText('Space name')).toHaveValue('');
  });
});

describe('new space errors', () => {
  it('keeps everything typed and shows the reason', async () => {
    actions.platformLinkAction.mockResolvedValue({ message: 'Short name “x.vercel.app” is a web address.' });
    render(<NewSpaceForm organizations={ORGANIZATIONS} />);
    fireEvent.change(screen.getByLabelText('Space name'), { target: { value: 'Banjo' } });
    fireEvent.change(screen.getByLabelText('Short name (slug)'), { target: { value: 'x.vercel.app' } });
    fireEvent.change(screen.getByLabelText('Owner email'), { target: { value: 'bo@example.com' } });
    fireEvent.change(screen.getByLabelText('Owner name'), { target: { value: 'Bo' } });
    fireEvent.submit(screen.getByRole('form', { name: 'New space' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/is a web address/);
    expect(screen.getByLabelText('Space name')).toHaveValue('Banjo');
    expect(screen.getByLabelText('Short name (slug)')).toHaveValue('x.vercel.app');
    expect(screen.getByLabelText('Owner email')).toHaveValue('bo@example.com');
    expect(screen.getByLabelText('Owner name')).toHaveValue('Bo');
  });
});

describe('people list', () => {
  const people: PlatformPersonRow[] = [
    { profile: { ...profile('u1', 'me@example.com'), isPlatformAdmin: true, isCreator: false }, role: 'admin', status: NEEDS_LINK, spaces: [] },
    { profile: profile('u2', 'bo@example.com'), role: 'creator', status: NEEDS_LINK, spaces: [SPACE] },
  ];

  it('shows role, sign-in status, spaces owned and marks you', () => {
    render(<PeopleTable people={people} viewerId="u1" />);
    const mine = screen.getByRole('row', { name: /me@example.com/ });
    expect(within(mine).getByText('You')).toBeInTheDocument();
    const other = screen.getByRole('row', { name: /bo@example.com/ });
    expect(within(other).getByRole('link', { name: 'bo@example.com' })).toHaveAttribute('href', '/admin/people/u2');
    expect(within(other).getByText('Creator')).toBeInTheDocument();
    expect(within(other).getByText('Not signed in yet')).toBeInTheDocument();
    expect(within(other).getByRole('button', { name: 'Actions for bo@example.com' })).toBeInTheDocument();
  });
});

describe('add person', () => {
  it('always ends with a sign-in link', async () => {
    actions.platformLinkAction.mockResolvedValue({ url: 'https://p.test/claim/t2' });
    render(<AddPersonDialog />);
    fireEvent.click(screen.getByRole('button', { name: 'Add person' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add person' });
    fireEvent.change(within(dialog).getByLabelText('Email'), { target: { value: 'new@example.com' } });
    expect(within(dialog).getByRole('combobox', { name: 'Role' })).toHaveValue('creator');
    fireEvent.submit(within(dialog).getByRole('form', { name: 'Add person' }));
    await waitFor(() => expect(within(dialog).getByLabelText('Sign-in link')).toHaveValue('https://p.test/claim/t2'));
    expect(within(dialog).getByText(/new@example.com is added/)).toBeInTheDocument();
  });
});

describe('person page', () => {
  const person: PlatformPerson = { profile: profile('u2', 'bo@example.com'), role: 'creator', status: NEEDS_LINK, spaces: [SPACE] };

  it('shows status with a copy-link button, role, owned spaces and remove', () => {
    render(<PersonDetail person={person} isYou={false} />);
    expect(screen.getByText(/has no working link/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copy sign-in link' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Role' })).toHaveValue('creator');
    expect(screen.getByRole('link', { name: 'Old-Time Fiddle' })).toHaveAttribute('href', '/admin/spaces/fiddle');
    expect(screen.getByRole('button', { name: 'Remove from platform' })).toBeInTheDocument();
  });

  it('your own page: no role change, link or remove', () => {
    render(<PersonDetail person={person} isYou />);
    expect(screen.getByText('You cannot change your own role.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Copy sign-in link' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Remove from platform' })).toBeNull();
  });

  it('no platform role: offers to add them back', () => {
    render(<PersonDetail person={{ ...person, role: null }} isYou={false} />);
    expect(screen.getByText('Has an account but no platform role.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add' })).toBeInTheDocument();
  });
});

describe('creator UI', () => {
  it('lists own spaces with status and an Open Studio button', () => {
    render(<CreatorSpaces spaces={[{ space: SPACE, address: 'http://fiddle.localhost:3000' }]} />);
    const card = screen.getByRole('region', { name: 'Old-Time Fiddle' });
    expect(within(card).getByRole('combobox', { name: 'Status' })).toHaveValue('draft');
    const studio = within(card).getByRole('link', { name: /^Open Studio/ });
    expect(studio).toHaveAttribute('href', '/open-studio/fiddle');
    expect(studio).toHaveAttribute('target', '_blank');
  });

  it('says the address is being set up instead of a dead Studio link', () => {
    render(<CreatorSpaces spaces={[{ space: SPACE, address: null }]} />);
    const card = screen.getByRole('region', { name: 'Old-Time Fiddle' });
    expect(within(card).queryByRole('link', { name: /^Open Studio/ })).toBeNull();
    expect(within(card).getByText(/being set up/)).toBeInTheDocument();
  });

  it('asks for name, slug and your name for a new space', () => {
    render(<NewOwnSpaceForm organizations={ORGANIZATIONS} />);
    expect(screen.getByLabelText('Space name')).toBeRequired();
    expect(screen.getByLabelText('Your name')).toBeRequired();
    expect(screen.getByRole('button', { name: 'Create space' })).toBeInTheDocument();
  });
});
