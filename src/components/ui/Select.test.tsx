import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Select } from './Select';

describe('Select', () => {
  it('shows a refreshed defaultValue after a form action (React form reset keeps the old one otherwise)', async () => {
    const action = vi.fn(async () => {});
    const Pick = ({ role }: { role: string }) => (
      <form action={action}>
        <Select name="role" aria-label="Role" defaultValue={role}>
          <option value="a">A</option>
          <option value="b">B</option>
        </Select>
        <button type="submit">Save</button>
      </form>
    );
    const { rerender } = render(<Pick role="a" />);
    fireEvent.change(screen.getByRole('combobox', { name: 'Role' }), { target: { value: 'b' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await vi.waitFor(() => expect(action).toHaveBeenCalled());
    rerender(<Pick role="b" />); // the server refresh
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.getByRole('combobox', { name: 'Role' })).toHaveValue('b');
  });
});
