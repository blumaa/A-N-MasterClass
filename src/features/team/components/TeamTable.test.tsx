import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { TeamRow } from '../api/team';

vi.mock('../actions', () => ({ teamAction: vi.fn() }));
const { TeamTable } = await import('./TeamTable');

const row = (over: Partial<TeamRow>): TeamRow => ({ profileId: 'p', role: 'support', displayName: 'X', email: 'x@test', editable: true, ...over });

describe('TeamTable', () => {
  it('own row is read-only; others get a role picker and Remove', () => {
    render(
      <TeamTable
        rows={[
          row({ profileId: 'o', role: 'owner', displayName: 'Olga', editable: false }),
          row({ profileId: 'a', role: 'assistant', displayName: 'Sam' }),
        ]}
      />,
    );
    expect(screen.getByText('Admin', { selector: ':not(option)' })).toBeTruthy();
    expect(screen.getByRole('combobox', { name: 'Role for Sam' })).toHaveProperty('value', 'assistant');
    expect(screen.queryByRole('combobox', { name: 'Role for Olga' })).toBeNull();
    expect(screen.getAllByRole('button', { name: 'Remove' })).toHaveLength(1);
  });
});
