import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useFormAction } from './useFormAction';

type State = { error: string } | 'ok' | null;

function Demo({ action }: { action: (prev: State, form: FormData) => Promise<State> }) {
  const { state, pending, form } = useFormAction(action, null, { resetWhen: (s) => s === 'ok' });
  return (
    <form {...form} aria-label="Demo">
      <input name="name" aria-label="Name" />
      <button type="submit" disabled={pending}>
        Save
      </button>
      {state && state !== 'ok' ? <p role="alert">{state.error}</p> : null}
      {state === 'ok' ? <p role="status">Saved</p> : null}
    </form>
  );
}

describe('useFormAction', () => {
  it('keeps what was typed when the action fails', async () => {
    const action = vi.fn(async () => ({ error: 'Nope' }));
    render(<Demo action={action} />);
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Ana' } });
    fireEvent.submit(screen.getByRole('form', { name: 'Demo' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Nope');
    expect(screen.getByLabelText('Name')).toHaveValue('Ana');
  });

  it('sends the typed values and clears them on success', async () => {
    const action = vi.fn(async (_prev: State, _form: FormData): Promise<State> => 'ok');
    render(<Demo action={action} />);
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Ana' } });
    fireEvent.submit(screen.getByRole('form', { name: 'Demo' }));
    expect(await screen.findByRole('status')).toBeInTheDocument();
    expect(action.mock.calls[0]?.[1].get('name')).toBe('Ana');
    await waitFor(() => expect(screen.getByLabelText('Name')).toHaveValue(''));
  });
});
