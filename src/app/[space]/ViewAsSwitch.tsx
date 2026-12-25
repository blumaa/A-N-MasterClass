// One button of the staff preview (G38): start a preview, or switch back (`to` null).
import { SubmitButton } from '@/components/SubmitButton/SubmitButton';
import { viewAsAction } from '@/features/auth/viewAsActions';
import type { ViewAs } from '@/lib/auth/viewAsMode';

const LABELS: Record<ViewAs, string> = { member: 'Use as member', unpaid: 'See as someone who hasn’t paid' };

export function ViewAsSwitch({ to }: { to: ViewAs | null }) {
  return (
    <form action={viewAsAction}>
      <input type="hidden" name="mode" value={to ?? ''} />
      <SubmitButton variant="ghost" size="sm">
        {to ? LABELS[to] : 'Switch back'}
      </SubmitButton>
    </form>
  );
}
