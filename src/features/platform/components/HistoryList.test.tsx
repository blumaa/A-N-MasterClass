import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { ChangeLogEntry } from '@/lib/data/types';
import { HistoryList } from './HistoryList';

const entry: ChangeLogEntry = {
  id: 'c1',
  organizationId: 'org',
  spaceId: 's1',
  actorId: 'boss',
  actorName: 'Sam',
  byPlatform: true,
  action: 'changed',
  what: 'pages',
  label: 'About',
  changes: [{ field: 'title', from: 'Me', to: 'About' }],
  createdAt: new Date('2026-12-27T10:00:00Z'),
};

describe('history list', () => {
  it('shows the change, its details and that the platform owner did it', () => {
    render(<HistoryList entries={[entry]} />);
    expect(screen.getByText('Sam changed page “About”')).toBeInTheDocument();
    expect(screen.getByText('Title: Me → About')).toBeInTheDocument();
    expect(screen.getByText('Platform owner')).toBeInTheDocument();
  });

  it('says when there is nothing', () => {
    render(<HistoryList entries={[]} />);
    expect(screen.getByText('No changes yet')).toBeInTheDocument();
  });
});
