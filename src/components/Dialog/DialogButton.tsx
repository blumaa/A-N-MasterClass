'use client';
// Button that opens its content in a dialog: "New program", "Preview". A form inside closes it when saved.
import { useState, type ReactNode } from 'react';
import { Button, Icon, type ButtonProps } from '@/components/ui/mds';
import { Dialog } from './Dialog';

type Props = {
  label: string;
  /** Dialog title. Default: the label. */
  title?: string;
  /** Icon-only button; `label` becomes its accessible name. */
  icon?: string;
  variant?: ButtonProps['variant'];
  children: ReactNode;
};

export function DialogButton({ label, title = label, icon, variant, children }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {icon ? (
        <Button variant={variant ?? 'ghost'} size="sm" iconOnly aria-label={label} onClick={() => setOpen(true)}>
          <Icon name={icon} />
        </Button>
      ) : (
        <Button variant={variant ?? 'primary'} size="sm" onClick={() => setOpen(true)}>
          {label}
        </Button>
      )}
      <Dialog open={open} onClose={() => setOpen(false)} title={title}>
        {children}
      </Dialog>
    </>
  );
}
