import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DayTimeFields } from './DayTimeFields';

const show = () => render(<DayTimeFields date="2030-01-07" start="19:00" end="20:30" />);
const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe('DayTimeFields', () => {
  it('starts filled in', () => {
    show();
    expect(screen.getByLabelText('Date')).toHaveValue('2030-01-07');
    expect(screen.getByLabelText('Starts')).toHaveValue('19:00');
    expect(screen.getByLabelText('Ends')).toHaveValue('20:30');
  });

  it('moving the start keeps the length; past midnight says so', () => {
    show();
    type('Starts', '21:15');
    expect(screen.getByLabelText('Ends')).toHaveValue('22:45');
    expect(screen.queryByText('Ends the next day.')).toBeNull();
    type('Starts', '23:00');
    expect(screen.getByLabelText(/^Ends/)).toHaveValue('00:30');
    expect(screen.getByText('Ends the next day.')).toBeInTheDocument();
  });

  it('an emptied start leaves the end alone', () => {
    show();
    type('Starts', '');
    expect(screen.getByLabelText('Ends')).toHaveValue('20:30');
  });
});
