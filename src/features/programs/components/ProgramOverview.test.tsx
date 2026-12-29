import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Product } from '@/lib/data/types';
import type { StepAccess } from '@/lib/programs/access';
import type { Outline } from '../api/outline';
import { ProgramOverview } from './ProgramOverview';

const program: Product = {
  id: 'p', spaceId: 's', kind: 'program', slug: 'floorwork', title: 'Floorwork', subtitle: 'Ten weeks',
  status: 'published', position: 0, themeOverride: null, certificates: false, coverPath: null, onFrontPage: true,
};
const NOW = new Date('2030-01-01T00:00:00Z');
const outline = (access: StepAccess, over: Partial<Outline> = {}): Outline => ({
  program,
  lessons: [
    { id: 'l1', title: 'Basics', description: null, status: 'published', access, completed: 1, steps: [{ id: 'a', title: 'Welcome', status: 'published', done: true, access }] },
    { id: 'l2', title: 'Rolling', description: null, status: 'published', access, completed: 0, steps: [{ id: 'b', title: 'First roll', status: 'published', done: false, access }] },
  ],
  completed: 1, total: 2, continueStepId: 'b', hasAccess: true, isEditor: false, certificateReady: false, ...over,
});
const offer = { price: '€49.00', href: '/buy/x', label: 'Buy now' };
const open = { kind: 'open' } as const;
const closed = { kind: 'no_grant' } as const;

describe('ProgramOverview', () => {
  it('to buy: price and button, steps listed without links or ticks', () => {
    render(<ProgramOverview outline={outline(closed, { hasAccess: false, completed: 0 })} now={NOW} coverSrc={null} offer={offer} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Floorwork' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Buy now, €49.00' })).toHaveAttribute('href', '/buy/x');
    expect(screen.getByText('Welcome')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Welcome' })).toBeNull();
    expect(screen.queryByLabelText('Complete')).toBeNull();
    expect(screen.queryByText('Enrol to unlock')).toBeNull();
  });

  it('owned: progress, Continue, the lesson with the next step open', () => {
    const { container } = render(<ProgramOverview outline={outline(open)} now={NOW} coverSrc={null} offer={null} />);
    for (const link of screen.getAllByRole('link', { name: 'Continue' })) expect(link).toHaveAttribute('href', '/programs/floorwork/b');
    expect(within(screen.getByRole('region', { name: 'At a glance' })).getByText('1 of 2 steps complete')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'First roll' })).toHaveAttribute('href', '/programs/floorwork/b');
    expect([...container.querySelectorAll('details')].map((d) => d.open)).toEqual([false, true]);
  });

  it('owned but a lesson still locked: says why', () => {
    render(<ProgramOverview outline={outline({ kind: 'locked' } as StepAccess)} now={NOW} coverSrc={null} offer={null} />);
    expect(screen.getAllByText('Complete the previous step to unlock')).toHaveLength(2);
  });

  it('not for sale: says who to ask, no button', () => {
    render(<ProgramOverview outline={outline(closed, { hasAccess: false })} now={NOW} coverSrc={null} offer={null} />);
    expect(screen.getByText('Not for sale right now')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Buy|Start|Continue/ })).toBeNull();
  });

  it('finished: certificate to download and share', () => {
    render(<ProgramOverview outline={outline(open, { certificateReady: true })} now={NOW} coverSrc={null} offer={null} share={<p>Share it</p>} />);
    const area = within(screen.getByRole('region', { name: 'Your certificate' }));
    expect(area.getByRole('link', { name: 'Download certificate' })).toHaveAttribute('href', '/programs/floorwork/certificate');
    expect(area.getByText('Share it')).toBeInTheDocument();
  });

  it('shows the cover only when there is one', () => {
    const { container, rerender } = render(<ProgramOverview outline={outline(open)} now={NOW} coverSrc={null} offer={null} />);
    expect(container.querySelector('img')).toBeNull();
    rerender(<ProgramOverview outline={outline(open)} now={NOW} coverSrc="/c.jpg" offer={null} />);
    expect(container.querySelector('img')).not.toBeNull();
  });
});
