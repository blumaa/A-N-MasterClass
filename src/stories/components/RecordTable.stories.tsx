import preview from '#storybook/preview';
import { RecordTable } from '@/components/RecordTable/RecordTable';
import { Badge, Button } from '@/components/ui/mds';

type Row = { id: string; name: string; email: string; joined: string };

const ROWS: Row[] = [
  { id: '1', name: 'Robin', email: 'robin@example.test', joined: '12/27/2026' },
  { id: '2', name: 'Sam', email: 'sam.with.a.long.address@example.test', joined: '' },
];

const table = (
  <RecordTable<Row>
    label="People"
    rows={ROWS}
    rowKey={(r) => r.id}
    columns={[
      { key: 'name', header: 'Name', cell: (r) => r.name, sortValue: (r) => r.name },
      { key: 'email', header: 'Email', cell: (r) => r.email },
      { key: 'joined', header: 'Joined', cell: (r) => r.joined },
      { key: 'role', header: 'Role', cell: () => <Badge>Admin</Badge> },
    ]}
    rowActions={() => (
      <Button size="sm" variant="secondary">
        Manage
      </Button>
    )}
  />
);

const meta = preview.meta({ title: 'Components/Page parts/Record table', component: RecordTable, tags: ['autodocs'] });

export const Wide = meta.story({ render: () => table });

export const Phone = meta.story({ render: () => <div style={{ inlineSize: 340 }}>{table}</div> });
