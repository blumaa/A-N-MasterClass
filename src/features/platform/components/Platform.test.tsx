import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Profile } from '@/lib/data/types';
import type { PlatformPerson } from '../api/people';
import type { PlatformSpaceDetail } from '../api/spaces';
import { AddPersonDialog } from './AddPersonDialog';
import { ClosingSection } from './ClosingSection';
import { NewSpaceForm } from './NewSpaceForm';
import { NewOrganizationForm } from './NewOrganizationForm';
import { OrganizationDetail } from './OrganizationDetail';
import { OrganizationsTable } from './OrganizationsTable';
import { PeopleTable } from './PeopleTable';
import { PersonDetail } from './PersonDetail';
import { LinkResult } from './SignInLink';
import { SpaceDetail } from './SpaceDetail';
import { SpacesTable } from './SpacesTable';

const actions = vi.hoisted(() => ({
  platformAction: vi.fn(),
  platformLinkAction: vi.fn(),
  newOrganizationAction: vi.fn(),
}));
vi.mock('../actions', () => actions);
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

const ORGANIZATIONS = [
  { id: 'org', slug: 'folk', name: 'Folk' },
  { id: 'org2', slug: 'jazz', name: 'Jazz' },
];
const SPACE = { id: 's1', organizationId: 'org', slug: 'fiddle', name: 'Old-Time Fiddle', status: 'draft', locale: 'en', isTest: true, libraryOn: false, frontPageText: null } as const;
const profile = (id: string, email: string): Profile => ({ id, email, isPlatformAdmin: true });
const NEEDS_LINK = { kind: 'needs_link' } as const;

describe('spaces list', () => {
  it('shows each space with owner, address, status and test flag, linked to its page', () => {
    render(<SpacesTable spaces={[{ space: SPACE, organization: 'Folk', address: 'https://fiddle.vercel.app', owners: ['ana@example.com'] }]} />);
    const row = screen.getByRole('row', { name: /Old-Time Fiddle/ });
    expect(within(row).getByRole('link', { name: 'Old-Time Fiddle' })).toHaveAttribute('href', '/admin/spaces/fiddle');
    expect(within(row).getByText('Folk')).toBeInTheDocument();
    expect(within(row).getByText('ana@example.com')).toBeInTheDocument();
    expect(within(row).getByText('fiddle.vercel.app')).toBeInTheDocument();
    expect(within(row).getByText('Draft')).toBeInTheDocument();
    expect(within(row).getByText('Test')).toBeInTheDocument();
  });

  it('flags a space with no web address', () => {
    render(<SpacesTable spaces={[{ space: SPACE, organization: 'Folk', address: null, owners: [] }]} />);
    expect(within(screen.getByRole('row', { name: /Old-Time Fiddle/ })).getByText('Needs web address')).toBeInTheDocument();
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
    render(<SpaceDetail detail={detail} organizations={ORGANIZATIONS} />);
    const owner = screen.getByRole('listitem', { name: 'ana@example.com' });
    expect(within(owner).getByText('Not signed in yet')).toBeInTheDocument();
    expect(within(owner).getByRole('button', { name: 'Copy sign-in link' })).toBeInTheDocument();
  });

  it('copies a fresh owner link in a dialog', async () => {
    actions.platformLinkAction.mockResolvedValue({ slug: 'fiddle', url: 'https://fiddle.example.com/claim/t1' });
    render(<SpaceDetail detail={detail} organizations={ORGANIZATIONS} />);
    fireEvent.click(screen.getByRole('button', { name: 'Copy sign-in link' }));
    const dialog = await screen.findByRole('dialog', { name: 'Sign-in link for ana@example.com' });
    expect(within(dialog).getByLabelText('Sign-in link')).toHaveValue('https://fiddle.example.com/claim/t1');
    const form = actions.platformLinkAction.mock.calls[0]?.[1] as FormData;
    expect(Object.fromEntries(form)).toEqual({ op: 'ownerLink', slug: 'fiddle', profileId: 'u1' });
  });

  it('lets the admin make a domain primary or remove it, and add one', () => {
    render(<SpaceDetail detail={detail} organizations={ORGANIZATIONS} />);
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
    render(<SpaceDetail detail={{ ...detail, address: null, domains: [] }} organizations={ORGANIZATIONS} />);
    expect(screen.getByText(/No web address yet/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Copy sign-in link' })).toBeNull();
    expect(screen.queryByRole('link', { name: /^Open Studio/ })).toBeNull();
    expect(screen.getByRole('combobox', { name: 'Use as' })).toHaveValue('true');
  });
});

describe('organization of a space', () => {
  const detail: PlatformSpaceDetail = { space: SPACE, address: null, domains: [], owners: [] };
  const confirmed = async (button: string, dialog: string) => {
    fireEvent.click(screen.getByRole('button', { name: button }));
    fireEvent.click(within(await screen.findByRole('alertdialog', { name: dialog })).getByRole('button', { name: button }));
    await waitFor(() => expect(actions.platformAction).toHaveBeenCalled());
    return Object.fromEntries(actions.platformAction.mock.lastCall?.[1] as FormData);
  };

  it('links to its organization and moves to another one after a yes', async () => {
    actions.platformAction.mockReset().mockResolvedValue(null);
    render(<SpaceDetail detail={detail} organizations={ORGANIZATIONS} />);
    expect(screen.getByRole('link', { name: 'Folk' })).toHaveAttribute('href', '/admin/organizations/folk');
    expect(within(screen.getByRole('combobox', { name: 'Connect to' })).getAllByRole('option').map((o) => o.textContent)).toEqual(['Jazz']);
    expect(await confirmed('Connect', 'Move Old-Time Fiddle?')).toEqual({ op: 'connect', space: 'fiddle', organizationId: 'org2' });
  });

  it('gets an organization of its own after a yes', async () => {
    actions.platformAction.mockReset().mockResolvedValue(null);
    render(<SpaceDetail detail={detail} organizations={ORGANIZATIONS.slice(0, 1)} />);
    expect(screen.queryByRole('combobox', { name: 'Connect to' })).toBeNull();
    expect(await confirmed('Disconnect', 'Disconnect Old-Time Fiddle?')).toEqual({ op: 'disconnect', space: 'fiddle', name: 'Old-Time Fiddle', slug: 'fiddle-home' });
  });
});

describe('organizations', () => {
  const HUB = { ...SPACE, id: 'org', slug: 'folk', name: 'Folk', status: 'live', isTest: false } as const;

  it('list: name, spaces, address', () => {
    render(<OrganizationsTable organizations={[{ space: HUB, address: null, spaces: [SPACE], closed: false }]} />);
    const row = screen.getByRole('row', { name: /Folk/ });
    expect(within(row).getByRole('link', { name: 'Folk' })).toHaveAttribute('href', '/admin/organizations/folk');
    expect(within(row).getByText('Old-Time Fiddle')).toBeInTheDocument();
    expect(within(row).getByText('Needs web address')).toBeInTheDocument();
  });

  it('page: its spaces, shared Studio, a new space there, a domain form', () => {
    render(
      <OrganizationDetail
        detail={{ space: HUB, address: 'https://folk.example.com', domains: [], spaces: [{ space: SPACE, organization: 'Folk', address: null, owners: [] }], mailbox: null, closing: null }}
        closingAction={vi.fn()}
      />,
    );
    expect(screen.getByText(/No mailbox yet/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Old-Time Fiddle' })).toHaveAttribute('href', '/admin/spaces/fiddle');
    expect(screen.getByRole('link', { name: /^Open Studio/ })).toHaveAttribute('href', '/open-studio/folk');
    expect(screen.getByRole('link', { name: 'New space' })).toHaveAttribute('href', '/admin/new-space?organization=folk');
    expect(screen.getByLabelText('Domain')).toBeRequired();
  });

  it('new one: sends name and short name', async () => {
    actions.newOrganizationAction.mockResolvedValue({ message: 'That address is already taken.' });
    render(<NewOrganizationForm />);
    fireEvent.change(screen.getByLabelText('Organization name'), { target: { value: 'Banjo' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create organization' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('already taken');
    expect(Object.fromEntries(actions.newOrganizationAction.mock.lastCall?.[1] as FormData)).toEqual({ op: 'createOrganization', name: 'Banjo', slug: '' });
  });
});

describe('new space (platform admin)', () => {
  it('ends with next steps and the owner link', async () => {
    actions.platformLinkAction.mockResolvedValue({ slug: 'banjo', url: null });
    render(<NewSpaceForm organizations={ORGANIZATIONS} />);
    fireEvent.change(screen.getByLabelText('Space name'), { target: { value: 'Banjo' } });
    fireEvent.change(screen.getByLabelText('Admin email'), { target: { value: 'bo@example.com' } });
    fireEvent.change(screen.getByLabelText('Admin name'), { target: { value: 'Bo' } });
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
    fireEvent.change(screen.getByLabelText('Admin email'), { target: { value: 'bo@example.com' } });
    fireEvent.change(screen.getByLabelText('Admin name'), { target: { value: 'Bo' } });
    fireEvent.submit(screen.getByRole('form', { name: 'New space' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/is a web address/);
    expect(screen.getByLabelText('Space name')).toHaveValue('Banjo');
    expect(screen.getByLabelText('Short name (slug)')).toHaveValue('x.vercel.app');
    expect(screen.getByLabelText('Admin email')).toHaveValue('bo@example.com');
    expect(screen.getByLabelText('Admin name')).toHaveValue('Bo');
  });
});

describe('people list', () => {
  const people: PlatformPerson[] = [
    { profile: profile('u1', 'me@example.com'), status: NEEDS_LINK, spaces: [] },
    { profile: profile('u2', 'bo@example.com'), status: NEEDS_LINK, spaces: [SPACE] },
  ];

  it('shows sign-in status, spaces owned and marks you', () => {
    render(<PeopleTable people={people} viewerId="u1" />);
    const mine = screen.getByRole('row', { name: /me@example.com/ });
    expect(within(mine).getByText('You')).toBeInTheDocument();
    const other = screen.getByRole('row', { name: /bo@example.com/ });
    expect(within(other).getByRole('link', { name: 'bo@example.com' })).toHaveAttribute('href', '/admin/people/u2');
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
    fireEvent.submit(within(dialog).getByRole('form', { name: 'Add person' }));
    await waitFor(() => expect(within(dialog).getByLabelText('Sign-in link')).toHaveValue('https://p.test/claim/t2'));
    expect(within(dialog).getByText(/new@example.com is added/)).toBeInTheDocument();
  });
});

describe('person page', () => {
  const person: PlatformPerson = { profile: profile('u2', 'bo@example.com'), status: NEEDS_LINK, spaces: [SPACE] };

  it('shows status with a copy-link button, owned spaces and remove', () => {
    render(<PersonDetail person={person} isYou={false} />);
    expect(screen.getByText(/has no working link/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copy sign-in link' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Old-Time Fiddle' })).toHaveAttribute('href', '/admin/spaces/fiddle');
    expect(screen.getByRole('button', { name: 'Remove from platform' })).toBeInTheDocument();
  });

  it('your own page: no link, no remove', () => {
    render(<PersonDetail person={person} isYou />);
    expect(screen.queryByRole('button', { name: 'Copy sign-in link' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Remove from platform' })).toBeNull();
  });

  it('not a platform admin: offers to add them back', () => {
    render(<PersonDetail person={{ ...person, profile: { ...person.profile, isPlatformAdmin: false } }} isYou={false} />);
    expect(screen.getByText('Has an account but is not a platform admin.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add' })).toBeInTheDocument();
  });
});

describe('closing an organization', () => {
  const until = { closedAt: new Date('2026-12-01T12:00:00Z'), accessUntil: new Date('2027-03-01T12:00:00Z') };
  const section = (over: Partial<Parameters<typeof ClosingSection>[0]>) =>
    render(<ClosingSection slug="folk" closing={null} mailbox action={vi.fn(async () => null)} {...over} />);

  it('open: the copy, what will happen, the short name typed first', () => {
    section({});
    expect(screen.getByRole('link', { name: 'Download copy' })).toHaveAttribute('href', '/admin/organizations/folk/copy.zip');
    expect(screen.getByLabelText('Type folk to confirm')).toBeRequired();
    expect(screen.getByRole('button', { name: 'Close organization' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete for good' })).toBeNull();
  });

  it('closed: what is left, no delete before the end date', () => {
    section({ closing: { ...until, ended: false, left: { running: 1, untold: 2 } }, mailbox: false });
    expect(screen.getByText('1 subscription still charges a member.')).toBeInTheDocument();
    expect(screen.getByText(/2 members have not got the email yet\. There is no mailbox/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again now' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete for good' })).toBeNull();
  });

  it('ended: can be deleted, short name typed first', () => {
    section({ closing: { ...until, ended: true, left: { running: 0, untold: 0 } } });
    expect(screen.getByText('Every subscription is stopped.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete for good' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Close organization' })).toBeNull();
  });
});
