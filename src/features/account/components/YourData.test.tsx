import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { YourData } from './YourData';

const leave = vi.fn(async () => null);
const remove = vi.fn(async () => null);
const show = (canLeave: boolean) =>
  render(<YourData exportHref="/account/data.json" spaceName="Alexander" organizationName="Discover" leaveAction={leave} deleteAction={remove} canLeave={canLeave} />);

describe('YourData', () => {
  it('links the export', () => {
    show(true);
    expect(screen.getByRole('link', { name: 'Download my data' })).toHaveAttribute('href', '/account/data.json');
  });

  it.each([
    ['Leave Discover', 'Leave Discover?'],
    ['Delete my login', 'Delete your login everywhere?'],
  ])('%s asks first', (button, title) => {
    show(true);
    fireEvent.click(screen.getByRole('button', { name: button }));
    expect(screen.getByRole('alertdialog', { name: title })).toBeInTheDocument();
    expect(leave).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
  });

  it('tells an admin why there is no button', () => {
    show(false);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText(/another admin/)).toBeInTheDocument();
  });
});
