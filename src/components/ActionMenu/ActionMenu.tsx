'use client';
// Menu whose items run a command or open a dialog. One place for row actions ("…") and
// for "New" menus. No items: no button.
import { useState, type ReactNode } from 'react';
import type { Confirm, FormAction } from '@/components/ActionForm/ActionForm';
import { Dialog } from '@/components/Dialog/Dialog';
import { useRunAction } from '@/components/forms/useRunAction';
import { Button, ConfirmDialog, Icon, Menu, MenuItem } from '@/components/ui/mds';

type Command = { label: string; fields: Record<string, string>; confirm?: Confirm; /** Toast after a success. */ done?: string };
type Opens = { label: string; dialog: ReactNode; /** Dialog title. Default: the label. */ title?: string };
export type ActionMenuItem = Command | Opens;

type Props = {
  /** Names the menu, e.g. "More for Safety basics". */
  label: string;
  items: readonly ActionMenuItem[];
  action: FormAction;
  /** Button text. Without it: a "…" button. */
  text?: string;
};

const isDanger = (item: ActionMenuItem) => 'confirm' in item && item.confirm !== undefined && item.confirm.tone !== 'warning';

export function ActionMenu({ label, items, action, text }: Props) {
  const { pending, run, confirmed } = useRunAction(action);
  const [asking, setAsking] = useState<Command | null>(null);
  // The label, not the item: an open dialog keeps showing fresh data after a save.
  const [showingLabel, setShowing] = useState<string | null>(null);
  const showing = items.find((i): i is Opens => 'dialog' in i && i.label === showingLabel);
  if (items.length === 0) return null;
  const select = (item: ActionMenuItem) => {
    if ('dialog' in item) setShowing(item.label);
    else if (item.confirm) setAsking(item);
    else run(item.fields, item.done);
  };
  return (
    <>
      <Menu
        label={label}
        trigger={
          text ? (
            <Button size="sm" loading={pending}>
              {text}
            </Button>
          ) : (
            <Button variant="ghost" size="sm" iconOnly aria-label={label} loading={pending}>
              <Icon name="more" />
            </Button>
          )
        }
      >
        {items.map((item) => (
          <MenuItem key={item.label} tone={isDanger(item) ? 'danger' : 'default'} onSelect={() => select(item)}>
            {item.label}
          </MenuItem>
        ))}
      </Menu>
      {asking?.confirm ? (
        <ConfirmDialog
          open
          onClose={() => setAsking(null)}
          onConfirm={() => confirmed(asking.fields, asking.done)}
          title={asking.confirm.title}
          description={asking.confirm.description}
          confirmLabel={asking.label}
          cancelLabel={asking.confirm.cancelLabel ?? 'Cancel'}
          tone={asking.confirm.tone ?? 'danger'}
        />
      ) : null}
      <Dialog open={showing !== undefined} onClose={() => setShowing(null)} title={showing?.title ?? showing?.label ?? ''}>
        {showing?.dialog}
      </Dialog>
    </>
  );
}
