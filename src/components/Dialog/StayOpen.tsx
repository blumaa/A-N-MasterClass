'use client';
// Forms in here save without closing the dialog: picking several people one after the other.
import type { ReactNode } from 'react';
import { DialogCloseProvider } from './dialogClose';

const stay = () => {};

export function StayOpen({ children }: { children: ReactNode }) {
  return <DialogCloseProvider value={stay}>{children}</DialogCloseProvider>;
}
