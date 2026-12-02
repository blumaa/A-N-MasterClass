// Studio > Coaching > Settings: booking rules as plain-word presets, and the Google Calendar
// connection (only for roles that manage space settings; null hides it).
import { ActionForm, type FormAction } from '@/components/ActionForm/ActionForm';
import { TimeZoneSelect } from '@/components/fields/fields';
import { Heading, Stack, Text } from '@/components/ui/mds';
import type { CalendarConnection, CoachSettings } from '@/lib/data/types';
import type { ConnectOutcome } from '../api/googleConnect';
import { durationLabel } from '../display';
import { CoachingForm } from './forms';
import { PresetSelect } from './PresetSelect';
import styles from './studio.module.css';

const OUTCOME: Record<ConnectOutcome, { text: string; tone: 'success' | 'danger' }> = {
  connected: { text: 'Google Calendar connected.', tone: 'success' },
  denied: { text: 'Google Calendar access was not granted.', tone: 'danger' },
  failed: { text: 'Connecting Google Calendar failed. Try again.', tone: 'danger' },
};

const BUFFERS = [0, 5, 10, 15, 30, 60];
const NOTICE = [0, 60, 120, 240, 720, 1440, 2880];
const WINDOW_DAYS = [7, 14, 30, 60, 90, 200];
const CUTOFF_HOURS = [0, 12, 24, 48, 72];

const days = (n: number) => `${n} days`;
const hours = (n: number) => (n === 0 ? 'Any time before' : durationLabel(n * 60));

export type CalendarProps = {
  connection: CalendarConnection | null;
  outcome: ConnectOutcome | null;
  connect: FormAction;
  disconnect: FormAction;
};

function Calendar({ connection, outcome, connect, disconnect }: CalendarProps) {
  return (
    <Stack gap="base">
      <Heading level={2} variant="subtitle">
        Google Calendar
      </Heading>
      {outcome ? (
        <Text role="status" tone={OUTCOME[outcome].tone}>
          {OUTCOME[outcome].text}
        </Text>
      ) : null}
      {connection ? (
        <>
          <Text>{`Connected as ${connection.accountEmail}. Busy times block slots; sessions are added to your calendar.`}</Text>
          <ActionForm action={disconnect} fields={{}} submit="Disconnect" variant="danger" confirm={{ title: 'Disconnect Google Calendar?', tone: 'warning' }} />
        </>
      ) : (
        <>
          <Text tone="muted">Connect to block busy times and add sessions to your calendar.</Text>
          <ActionForm action={connect} fields={{}} submit="Connect Google Calendar" variant="primary" />
        </>
      )}
    </Stack>
  );
}

export function CoachingSettings({ settings: s, calendar }: { settings: CoachSettings; calendar: CalendarProps | null }) {
  return (
    <Stack gap="loose">
      <Stack gap="base">
        <Heading level={2} variant="subtitle">
          Booking rules
        </Heading>
        <CoachingForm fields={{ op: 'saveSettings' }} submit="Save settings">
          <TimeZoneSelect value={s.timeZone} />
          <div className={styles.fields}>
            <PresetSelect name="bufferBeforeMin" label="Buffer before" hint="Free time kept before each session." value={s.bufferBeforeMin} presets={BUFFERS} format={durationLabel} />
            <PresetSelect name="bufferAfterMin" label="Buffer after" hint="Free time kept after each session." value={s.bufferAfterMin} presets={BUFFERS} format={durationLabel} />
          </div>
          <div className={styles.fields}>
            <PresetSelect name="minNoticeMin" label="Minimum notice" hint="How soon a client can book." value={s.minNoticeMin} presets={NOTICE} format={durationLabel} />
            <PresetSelect name="windowDays" label="Booking window" hint="How far ahead a client can book." value={s.windowDays} presets={WINDOW_DAYS} format={days} />
            <PresetSelect name="cancelCutoffHours" label="Change cutoff" hint="Clients can move or cancel until this long before." value={s.cancelCutoffHours} presets={CUTOFF_HOURS} format={hours} />
          </div>
        </CoachingForm>
      </Stack>
      {calendar ? <Calendar {...calendar} /> : null}
    </Stack>
  );
}
