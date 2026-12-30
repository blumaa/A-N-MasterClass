import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PeopleList } from './PeopleList';

vi.mock('next/navigation', () => ({ usePathname: () => '/studio/people' }));
vi.mock('../actions', () => ({ peopleAction: vi.fn(), addPersonAction: vi.fn() }));

const addedAt = new Date('2026-12-10T12:00:00Z');

describe('PeopleList', () => {
  it('opens people with an account; a contact without one has no link', () => {
    const people = [
      { profileId: 'p1', email: 'robin@test', displayName: 'Robin', addedAt },
      { profileId: null, email: 'news@test', displayName: null, addedAt },
    ];
    render(<PeopleList view={{ people, offers: [] }} locale="en" />);
    const robin = screen.getByRole('link', { name: /Robin/ });
    expect(robin).toHaveAttribute('href', '/studio/people/p1');
    expect(robin).toHaveTextContent('robin@test · Added 12/10/2026');
    expect(screen.getByText('news@test')).toBeInTheDocument();
    expect(screen.getByText('No account')).toBeInTheDocument();
    expect(screen.getAllByRole('link')).toHaveLength(1);
  });

  it('has the add button, also when there is nobody', () => {
    render(<PeopleList view={{ people: [], offers: [] }} locale="en" />);
    expect(screen.getByRole('button', { name: 'Add person' })).toBeInTheDocument();
    expect(screen.getByText('No people yet')).toBeInTheDocument();
  });
});
