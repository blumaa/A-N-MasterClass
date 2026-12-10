import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { PlatformSpaceDetail } from '../api/spaces';
import { ClaimLink } from './ClaimLink';
import { CreatorSpaces, NewOwnSpaceForm } from './CreatorSpaces';
import { PlatformPeople } from './PlatformPeople';
import { SpaceDetail } from './SpaceDetail';
import { SpacesTable } from './SpacesTable';

vi.mock('../actions', () => ({ platformAction: vi.fn(), platformClaimAction: vi.fn(), platformPersonAction: vi.fn() }));

const SPACE = { id: 's1', slug: 'fiddle', name: 'Old-Time Fiddle', status: 'draft', locale: 'en', isTest: true } as const;

describe('platform admin UI', () => {
  it('lists spaces with status, test flag and a link to each', () => {
    render(<SpacesTable spaces={[{ space: SPACE, address: 'https://fiddle.vercel.app' }]} />);
    const row = screen.getByRole('row', { name: /Old-Time Fiddle/ });
    expect(within(row).getByRole('link', { name: 'Old-Time Fiddle' })).toHaveAttribute('href', '/spaces/fiddle');
    expect(within(row).getByText('Draft')).toBeInTheDocument();
    expect(within(row).getByText('Test')).toBeInTheDocument();
    expect(within(row).queryByText('Needs domain')).toBeNull();
  });

  it('flags a space with no address yet', () => {
    render(<SpacesTable spaces={[{ space: SPACE, address: null }]} />);
    expect(within(screen.getByRole('row', { name: /Old-Time Fiddle/ })).getByText('Needs domain')).toBeInTheDocument();
  });

  it('explains a claim link that cannot be made without an address', () => {
    render(<ClaimLink slug="fiddle" claimUrl={null} />);
    expect(screen.queryByLabelText('Owner sign-in link')).toBeNull();
    expect(screen.getByText(/no address yet/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Manage fiddle/ })).toHaveAttribute('href', '/spaces/fiddle');
  });

  it('shows a claim link to copy and where to manage the space', () => {
    render(<ClaimLink slug="fiddle" claimUrl="http://fiddle.localhost:3000/claim/abc" />);
    expect(screen.getByLabelText('Owner sign-in link')).toHaveValue('http://fiddle.localhost:3000/claim/abc');
    expect(screen.getByRole('link', { name: /Manage fiddle/ })).toHaveAttribute('href', '/spaces/fiddle');
  });

  it('shows owners, domains with remove, status and the add-domain form', () => {
    const detail: PlatformSpaceDetail = {
      space: SPACE,
      domains: [{ host: 'fiddle.example.com', spaceId: 's1', isPrimary: true }],
      owners: [{ email: 'ana@example.com', displayName: 'Ana' }],
    };
    render(<SpaceDetail detail={detail} spaceUrl="http://fiddle.localhost:3000" />);
    expect(screen.getByText(/ana@example.com/)).toBeInTheDocument();
    expect(screen.getByText('fiddle.example.com')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remove' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Status' })).toHaveValue('draft');
    expect(screen.getByRole('option', { name: 'Live' })).toHaveValue('live');
    expect(screen.getByLabelText('Domain')).toBeRequired();
    expect(screen.getByRole('link', { name: 'http://fiddle.localhost:3000' })).toHaveAttribute('href', 'http://fiddle.localhost:3000');
  });

  it('tells the admin to attach a domain when the space has no address', () => {
    const detail: PlatformSpaceDetail = { space: SPACE, domains: [], owners: [] };
    render(<SpaceDetail detail={detail} spaceUrl={null} />);
    expect(screen.getByText(/No address yet/)).toBeInTheDocument();
  });

  it('lists platform people with role, change and remove (not for yourself), and the add form', () => {
    const people = [
      { id: 'u1', email: 'me@example.com', isPlatformAdmin: true, isCreator: false },
      { id: 'u2', email: 'bo@example.com', isPlatformAdmin: false, isCreator: true },
    ];
    render(<PlatformPeople people={people} viewerId="u1" />);
    const mine = screen.getByRole('listitem', { name: 'me@example.com' });
    expect(within(mine).getByText('You')).toBeInTheDocument();
    expect(within(mine).getByText('Super admin')).toBeInTheDocument();
    expect(within(mine).queryByRole('button')).toBeNull();
    const other = screen.getByRole('listitem', { name: 'bo@example.com' });
    expect(within(other).getByRole('combobox', { name: 'Role' })).toHaveValue('creator');
    expect(within(other).getByRole('button', { name: 'Save role' })).toBeInTheDocument();
    expect(within(other).getByRole('button', { name: 'Remove' })).toBeInTheDocument();
    const add = screen.getByRole('form', { name: 'Add person' });
    expect(within(add).getByLabelText('Email')).toBeRequired();
    expect(within(add).getByRole('combobox', { name: 'Role' })).toHaveValue('creator');
    expect(within(add).getByRole('button', { name: 'Add person' })).toBeInTheDocument();
  });
});

describe('creator UI', () => {
  it('lists own spaces with status and an Open Studio link', () => {
    render(<CreatorSpaces spaces={[{ space: SPACE, address: 'http://fiddle.localhost:3000' }]} />);
    const item = screen.getByRole('listitem', { name: 'Old-Time Fiddle' });
    expect(within(item).getByRole('combobox', { name: 'Status' })).toHaveValue('draft');
    expect(within(item).getByRole('link', { name: 'Open Studio' })).toHaveAttribute('href', 'http://fiddle.localhost:3000/studio');
  });

  it('says the address is being set up instead of a dead Studio link', () => {
    render(<CreatorSpaces spaces={[{ space: SPACE, address: null }]} />);
    const item = screen.getByRole('listitem', { name: 'Old-Time Fiddle' });
    expect(within(item).queryByRole('link', { name: 'Open Studio' })).toBeNull();
    expect(within(item).getByText('Address being set up')).toBeInTheDocument();
  });

  it('says when there are no spaces yet', () => {
    render(<CreatorSpaces spaces={[]} />);
    expect(screen.getByText('No spaces yet. Create your first one below.')).toBeInTheDocument();
  });

  it('asks for name, address and your name for a new space', () => {
    render(<NewOwnSpaceForm />);
    expect(screen.getByLabelText('Space name')).toBeRequired();
    expect(screen.getByLabelText('Your name')).toBeRequired();
    expect(screen.getByRole('button', { name: 'Create space' })).toBeInTheDocument();
  });
});
