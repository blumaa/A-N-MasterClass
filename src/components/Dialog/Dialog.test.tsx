import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ActionForm } from '@/components/ActionForm/ActionForm';
import { Toasts } from '@/components/Toasts/Toasts';
import { DialogButton } from './DialogButton';

const saved = vi.fn(async () => null);
const open = () => {
  render(
    <Toasts>
      <DialogButton label="New">
        <input type="search" aria-label="Search" />
        <ActionForm action={saved} fields={{}} submit="Save">
          <input name="title" aria-label="Title" />
        </ActionForm>
      </DialogButton>
    </Toasts>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'New' }));
};
const type = (label: string) => fireEvent.input(screen.getByLabelText(label), { target: { value: 'Knots' } });
const close = () => fireEvent.click(screen.getByRole('button', { name: 'Close' }));
const gone = () => waitFor(() => expect(screen.queryByLabelText('Title')).toBeNull());

describe('Dialog', () => {
  it('closes at once when nothing was typed, or only a search', async () => {
    open();
    type('Search');
    close();
    await gone();
  });

  it('does not ask once the form cleared itself', async () => {
    open();
    type('Title');
    fireEvent.reset(screen.getByLabelText('Title').closest('form')!);
    close();
    await gone();
  });

  it('asks before it throws typed text away', async () => {
    open();
    type('Title');
    close();
    expect(await screen.findByText('Discard changes?')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Keep editing' }));
    expect(screen.getByLabelText('Title')).toHaveValue('Knots');
    close();
    fireEvent.click(await screen.findByRole('button', { name: 'Discard' }));
    await gone();
  });

  it('closes without a question after a save', async () => {
    open();
    type('Title');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await gone();
    expect(screen.queryByText('Discard changes?')).toBeNull();
  });
});
