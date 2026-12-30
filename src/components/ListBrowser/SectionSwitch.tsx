'use client';
// Top of a Studio list: which kind of thing it shows, with the number found. And what to say when nothing is found.
import { EmptyState, SegmentedControl } from '@/components/ui/mds';
import styles from './SectionSwitch.module.css';

type Section<V extends string> = { value: V; label: string; found: number };

type Props<V extends string> = { sections: readonly Section<V>[]; value: V; onChange: (value: V) => void };

export function SectionSwitch<V extends string>({ sections, value, onChange }: Props<V>) {
  return (
    <SegmentedControl
      fullWidth
      className={styles.sections}
      label="Show"
      options={sections.map((s) => ({ value: s.value, label: `${s.label} ${s.found}` }))}
      value={value}
      onChange={onChange}
    />
  );
}

export function NothingMatches({ sections }: { sections: readonly Section<string>[] }) {
  const elsewhere = sections.filter((s) => s.found > 0).map((s) => s.label);
  return <EmptyState title="Nothing matches" description={elsewhere.length > 0 ? `Look in ${elsewhere.join(' and ')}.` : 'Try other words.'} />;
}
