'use client';
// "Leave without saving?" for links inside the app. Mounted once, in the root layout.
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ConfirmDialog } from '@/components/ui/mds';
import { answerWith, type Leaving } from './leaveGuard';

export function LeaveQuestion() {
  const router = useRouter();
  const [leaving, setLeaving] = useState<Leaving | null>(null);
  useEffect(() => answerWith(setLeaving), []);
  return (
    <ConfirmDialog
      open={leaving !== null}
      onClose={() => setLeaving(null)}
      onConfirm={async () => {
        if (leaving) router.push(leaving.href, { scroll: leaving.scroll });
      }}
      title="Leave without saving?"
      description="What you changed here is not saved yet."
      confirmLabel="Leave"
      cancelLabel="Stay"
      tone="warning"
    />
  );
}
