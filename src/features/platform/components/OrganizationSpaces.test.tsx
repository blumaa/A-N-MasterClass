import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { SpaceStatus } from '@/lib/data/types';
import type { OrganizationSpace } from '../api/ownSpaces';
import { NewSpace, OrganizationSpaces } from './OrganizationSpaces';

vi.mock('../ownSpaceActions', () => ({ ownSpaceAction: vi.fn() }));

const entry = (status: SpaceStatus, over: Partial<OrganizationSpace> = {}): OrganizationSpace => ({
  space: { id: 's1', organizationId: 'org', slug: 'fiddle', name: 'Old-Time Fiddle', status, locale: 'en', isTest: true, libraryOn: false, frontPageText: null },
  address: 'http://fiddle.localhost:3000',
  own: true,
  ...over,
});
const card = () => within(screen.getByRole('region', { name: 'Old-Time Fiddle' }));

describe('spaces of an organization in its Studio (G48)', () => {
  it('own draft: into its Studio, publish', () => {
    render(<OrganizationSpaces spaces={[entry('draft')]} canCreate />);
    expect(card().getByRole('link', { name: /^Open Studio/ })).toHaveAttribute('href', '/open/fiddle?next=%2Fstudio');
    expect(card().getByRole('button', { name: 'Publish' })).toBeInTheDocument();
  });

  it('own open space: hiding asks first; a hidden one can be shown again', async () => {
    const { rerender } = render(<OrganizationSpaces spaces={[entry('live')]} canCreate />);
    fireEvent.click(card().getByRole('button', { name: 'Hide' }));
    expect(await screen.findByText(/People who bought keep access/)).toBeInTheDocument();
    rerender(<OrganizationSpaces spaces={[entry('archived')]} canCreate />);
    expect(card().getByRole('button', { name: 'Show again' })).toBeInTheDocument();
  });

  it('no web address yet: says so, nothing to open or publish', () => {
    render(<OrganizationSpaces spaces={[entry('draft', { address: null })]} canCreate />);
    expect(card().getByText(/Web address being set up/)).toBeInTheDocument();
    expect(card().queryByRole('link')).toBeNull();
    expect(card().queryByRole('button')).toBeNull();
  });

  it('the space of another admin: only name, status and address', () => {
    render(<OrganizationSpaces spaces={[entry('live', { own: false })]} canCreate />);
    expect(card().getByText('fiddle.localhost:3000')).toBeInTheDocument();
    expect(card().queryByRole('link')).toBeNull();
    expect(card().queryByRole('button')).toBeNull();
  });

  it('a new space needs a name; a platform admin makes them on the platform', () => {
    render(<OrganizationSpaces spaces={[]} canCreate={false} />);
    expect(screen.getByText(/platform admin area/)).toBeInTheDocument();
    render(<NewSpace />);
    fireEvent.click(screen.getByRole('button', { name: 'New space' }));
    expect(screen.getByLabelText('Space name')).toBeRequired();
    expect(screen.getByRole('button', { name: 'Create space' })).toBeInTheDocument();
  });
});
