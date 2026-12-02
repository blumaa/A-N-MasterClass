'use client';
// New date override: a day off by default, or other hours that replace the weekly ones that day.
// Blocked = no start/end posted (the parser reads that as unavailable).
import { useState } from 'react';
import { Field, Input, Switch } from '@/components/ui/mds';
import { CoachingForm } from './forms';
import styles from './studio.module.css';

export function OverrideForm() {
  const [blocked, setBlocked] = useState(true);
  return (
    <CoachingForm fields={{ op: 'addOverride' }} submit="Add date" done="Date added">
      <div className={styles.fields}>
        <Field label="Date">
          <Input type="date" name="date" required />
        </Field>
        {blocked ? null : (
          <>
            <Field label="From">
              <Input type="time" name="start" defaultValue="09:00" step={900} required />
            </Field>
            <Field label="To">
              <Input type="time" name="end" defaultValue="17:00" step={900} required />
            </Field>
          </>
        )}
      </div>
      <Switch label="Unavailable all day" checked={blocked} onChange={(e) => setBlocked(e.target.checked)} />
    </CoachingForm>
  );
}
