'use client';
// "…" on a post, reply or chat line: moderation, delete and report in one place (G40 design).
// Nothing to do: no button.
import { ActionForm, type FormAction } from '@/components/ActionForm/ActionForm';
import { ActionMenu } from '@/components/ActionMenu/ActionMenu';
import { Field, Textarea } from '@/components/ui/mds';
import { REPORT_REASON_MAX } from '@/lib/data/limits';
import type { ReportTarget } from '@/lib/data/types';

export type MoreItem = {
  label: string;
  fields: Record<string, string>;
  /** Asks first; such an item is destructive. */
  confirm?: { title: string; description?: string };
};

type Report = { action: FormAction; targetType: ReportTarget; targetId: string };

type Props = {
  /** Names the button, e.g. "More for Robin's post". */
  label: string;
  items: readonly MoreItem[];
  action: FormAction;
  /** Sends a report to the moderators (action from app/: it pushes). */
  report?: Report;
};

const reportItem = ({ action, targetType, targetId }: Report) => ({
  label: 'Report',
  title: 'Report to the moderators',
  dialog: (
    <ActionForm action={action} fields={{ op: 'report', targetType, targetId }} submit="Send report">
      <Field label="Reason (optional)">
        <Textarea name="reason" rows={3} maxLength={REPORT_REASON_MAX} />
      </Field>
    </ActionForm>
  ),
});

export function MoreMenu({ label, items, action, report }: Props) {
  return <ActionMenu label={label} action={action} items={report ? [...items, reportItem(report)] : items} />;
}
