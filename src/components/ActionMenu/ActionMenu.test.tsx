import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ActionForm } from '@/components/ActionForm/ActionForm';
import { DialogButton } from '@/components/Dialog/DialogButton';
import { Toasts } from '@/components/Toasts/Toasts';
import { ActionMenu } from './ActionMenu';

const open = async (item: string) => {
  fireEvent.click(screen.getByRole('button', { name: 'More for Knots' }));
  fireEvent.click(await screen.findByRole('menuitem', { name: item }));
};

describe('ActionMenu', () => {
  it('runs, asks first, or opens a dialog', async () => {
    const action = vi.fn(async (_prev: unknown, _form: FormData) => null);
    render(
      <Toasts>
        <ActionMenu
          label="More for Knots"
          action={action}
          items={[
            { label: 'Publish', fields: { op: 'publish' }, done: 'Published' },
            { label: 'Delete', fields: { op: 'delete' }, confirm: { title: 'Delete it?' } },
            { label: 'Details', dialog: <p>Inside</p> },
          ]}
        />
      </Toasts>,
    );
    await open('Publish');
    expect(await screen.findByText('Published')).toBeInTheDocument();
    expect(action.mock.calls[0]?.[1].get('op')).toBe('publish');
    await open('Delete');
    expect(await screen.findByText('Delete it?')).toBeInTheDocument();
    expect(action).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(action).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.queryByText('Delete it?')).toBeNull());
    await open('Details');
    expect(await screen.findByText('Inside')).toBeInTheDocument();
  });

  it('an open dialog follows new data', async () => {
    const menu = (text: string) => (
      <Toasts>
        <ActionMenu label="More for Knots" action={vi.fn()} items={[{ label: 'Members', dialog: <p>{text}</p> }]} />
      </Toasts>
    );
    const { rerender } = render(menu('Nobody'));
    await open('Members');
    rerender(menu('Kim'));
    expect(await screen.findByText('Kim')).toBeInTheDocument();
  });

  it('shows nothing without items', () => {
    render(<ActionMenu label="More" action={vi.fn()} items={[]} />);
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('DialogButton', () => {
  const show = (result: { message: string } | null) =>
    render(
      <Toasts>
        <DialogButton label="New program">
          <ActionForm action={async () => result} fields={{}} submit="Create">
            <input name="title" aria-label="Title" />
          </ActionForm>
        </DialogButton>
      </Toasts>,
    );

  it('closes after its form saved', async () => {
    show(null);
    expect(screen.queryByLabelText('Title')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'New program' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Create' }));
    await waitFor(() => expect(screen.queryByLabelText('Title')).toBeNull());
  });

  it('stays open and says why when the form fails', async () => {
    show({ message: 'Name taken.' });
    fireEvent.click(screen.getByRole('button', { name: 'New program' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Create' }));
    expect(await screen.findByText('Name taken.')).toBeInTheDocument();
    expect(screen.getByLabelText('Title')).toBeInTheDocument();
  });
});
