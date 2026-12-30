import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { askFirst, holdBack } from './leaveGuard';
import { LeaveQuestion } from './LeaveQuestion';
import { act } from 'react';

const push = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
let release = () => {};
afterEach(() => release());

it('leaves only after a yes', async () => {
  release = holdBack({});
  render(<LeaveQuestion />);
  act(() => void askFirst('/next', false));
  fireEvent.click(await screen.findByRole('button', { name: 'Stay' }));
  expect(push).not.toHaveBeenCalled();
  act(() => void askFirst('/next', false));
  fireEvent.click(await screen.findByRole('button', { name: 'Leave' }));
  await waitFor(() => expect(push).toHaveBeenCalledWith('/next', { scroll: false }));
});
