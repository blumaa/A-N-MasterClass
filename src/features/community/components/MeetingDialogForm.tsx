'use client';
// Meeting form inside the club calendar's dialog: a success closes the dialog.
import { useRouter } from 'next/navigation';
import type { ActionFormProps } from '@/components/ActionForm/ActionForm';
import { EventsForm } from './EventsForm';

export function MeetingDialogForm({ closeHref, ...props }: Omit<ActionFormProps, 'action' | 'onDone'> & { closeHref: string }) {
  const router = useRouter();
  return <EventsForm {...props} onDone={() => router.replace(closeHref, { scroll: false })} />;
}
