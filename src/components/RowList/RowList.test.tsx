import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { RowList } from './RowList';

it('adds and removes rows; names never repeat; removing counts as a change', () => {
  const onInput = vi.fn();
  render(
    <form onInput={onInput}>
      <RowList title="Cards" itemLabel="Card" items={['One', 'Two']}>
        {(item, row) => <input aria-label="Title" name={`i.${row}.title`} defaultValue={item ?? ''} />}
      </RowList>
    </form>,
  );
  const names = () => screen.queryAllByLabelText('Title').map((i) => i.getAttribute('name'));
  expect(names()).toEqual(['i.0.title', 'i.1.title']);
  fireEvent.click(screen.getByRole('button', { name: 'Remove card 1' }));
  expect(screen.queryByDisplayValue('One')).toBeNull();
  expect(onInput).toHaveBeenCalledOnce();
  fireEvent.click(screen.getByRole('button', { name: 'Add card' }));
  expect(names()).toEqual(['i.1.title', 'i.2.title']);
  expect(screen.getAllByLabelText('Title')[1]).toHaveFocus();
});
