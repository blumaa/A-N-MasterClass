import { render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { RecordTable } from './RecordTable';

type Row = { id: string; name: string; email: string };
const rows: Row[] = [{ id: '1', name: 'Robin', email: 'robin@example.test' }];
const columns = [
  { key: 'name', header: 'Name', cell: (r: Row) => r.name, sortValue: (r: Row) => r.name },
  { key: 'email', header: 'Email', cell: (r: Row) => r.email },
];

it('stays a real table with named columns', () => {
  render(<RecordTable label="People" rows={rows} rowKey={(r) => r.id} columns={columns} />);
  const table = screen.getByRole('table', { name: 'People' });
  expect(within(table).getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Name', 'Email']);
  expect(within(table).getByRole('cell', { name: 'robin@example.test' })).toBeInTheDocument();
});

it('each value carries its column name for the stacked phone view, except the first (row title)', () => {
  render(<RecordTable label="People" rows={rows} rowKey={(r) => r.id} columns={columns} />);
  expect(screen.getByText('robin@example.test').closest('[data-label]')).toHaveAttribute('data-label', 'Email');
  expect(screen.getByText('Robin').closest('[data-label]')).toBeNull();
});

it('row actions sit in their own column', () => {
  render(<RecordTable label="People" rows={rows} rowKey={(r) => r.id} columns={columns} rowActions={(r) => <button>{`Remove ${r.name}`}</button>} />);
  expect(screen.getByRole('columnheader', { name: 'Actions' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Remove Robin' })).toBeInTheDocument();
});
