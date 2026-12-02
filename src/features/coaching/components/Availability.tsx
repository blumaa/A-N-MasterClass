// Studio > Coaching > Availability: weekly hours (Calendly-style rows), then date overrides
// (a day off, or other hours on one date).
import { Heading, Stack, Text } from '@/components/ui/mds';
import type { AvailabilityOverride, AvailabilityRule } from '@/lib/data/types';
import { clockLabel, dayLabel } from '../display';
import { CoachingForm } from './forms';
import { OverrideForm } from './OverrideForm';
import { WeekEditor } from './WeekEditor';
import styles from './studio.module.css';

type Props = {
  rules: readonly AvailabilityRule[];
  defaultHours: boolean;
  overrides: readonly AvailabilityOverride[];
  timeZone: string;
};

const hoursOf = (o: AvailabilityOverride): string =>
  o.startMinute === null || o.endMinute === null ? 'Unavailable' : `${clockLabel(o.startMinute)} – ${clockLabel(o.endMinute)}`;

export function Availability({ rules, defaultHours, overrides, timeZone }: Props) {
  return (
    <Stack gap="loose">
      <Stack gap="base">
        <Heading level={2} variant="subtitle">
          Weekly hours
        </Heading>
        <WeekEditor rules={rules} defaultHours={defaultHours} timeZone={timeZone} />
      </Stack>
      <Stack gap="base">
        <Heading level={2} variant="subtitle">
          Date overrides
        </Heading>
        <Text tone="muted">Take a day off, or set other hours for one date. They replace the weekly hours that day.</Text>
        {overrides.length > 0 ? (
          <ul aria-label="Date overrides" className={styles.rows}>
            {overrides.map((o) => (
              <li key={o.id} className={styles.row}>
                <Stack gap="hairline">
                  <Text>{dayLabel(o.date)}</Text>
                  <Text tone="muted">{hoursOf(o)}</Text>
                </Stack>
                <CoachingForm inline variant="ghost" submit="Remove" done="Removed" fields={{ op: 'deleteOverride', overrideId: o.id }} />
              </li>
            ))}
          </ul>
        ) : null}
        <OverrideForm />
      </Stack>
    </Stack>
  );
}
