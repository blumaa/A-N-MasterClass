'use client';
// "…" on a post, reply or chat line: moderation, delete and report in one place (G40 design).
// Nothing to do: no button.
import { useState } from 'react';
import { ActionForm, type FormAction } from '@/components/ActionForm/ActionForm';
import { useRunAction } from '@/components/forms/useRunAction';
import { Button, ConfirmDialog, Field, Icon, Menu, MenuItem, Modal, ModalBody, ModalHeader, Textarea } from '@/components/ui/mds';
import { REPORT_REASON_MAX } from '@/lib/data/limits';
import type { ReportTarget } from '@/lib/data/types';

export type MoreItem = {
  label: string;
  fields: Record<string, string>;
  /** Asks first; such an item is destructive. */
  confirm?: { title: string; description?: string };
};

type Props = {
  /** Names the button, e.g. "More for Robin's post". */
  label: string;
  items: readonly MoreItem[];
  action: FormAction;
  /** Sends a report to the moderators (action from app/: it pushes). */
  report?: { action: FormAction; targetType: ReportTarget; targetId: string };
};

export function MoreMenu({ label, items, action, report }: Props) {
  const { pending, run, confirmed } = useRunAction(action);
  const [asking, setAsking] = useState<MoreItem | null>(null);
  const [reporting, setReporting] = useState(false);
  if (items.length === 0 && !report) return null;
  const closeReport = () => setReporting(false);
  return (
    <>
      <Menu
        label={label}
        trigger={
          <Button variant="ghost" size="sm" iconOnly aria-label={label} loading={pending}>
            <Icon name="more" />
          </Button>
        }
      >
        {items.map((item) => (
          <MenuItem key={item.label} tone={item.confirm ? 'danger' : 'default'} onSelect={() => (item.confirm ? setAsking(item) : run(item.fields))}>
            {item.label}
          </MenuItem>
        ))}
        {report ? <MenuItem onSelect={() => setReporting(true)}>Report</MenuItem> : null}
      </Menu>
      {asking?.confirm ? (
        <ConfirmDialog
          open
          onClose={() => setAsking(null)}
          onConfirm={() => confirmed(asking.fields)}
          title={asking.confirm.title}
          description={asking.confirm.description}
          confirmLabel={asking.label}
          cancelLabel="Cancel"
          tone="danger"
        />
      ) : null}
      {report ? (
        <Modal open={reporting} onClose={closeReport} label="Report to the moderators">
          <ModalHeader>Report to the moderators</ModalHeader>
          <ModalBody>
            <ActionForm
              action={report.action}
              fields={{ op: 'report', targetType: report.targetType, targetId: report.targetId }}
              submit="Send report"
              onDone={closeReport}
            >
              <Field label="Reason (optional)">
                <Textarea name="reason" rows={3} maxLength={REPORT_REASON_MAX} />
              </Field>
            </ActionForm>
          </ModalBody>
        </Modal>
      ) : null}
    </>
  );
}
