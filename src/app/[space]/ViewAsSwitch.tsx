// Super admin's view-as form: "View as member" while viewing as admin, "Switch back" while as member.
import { SubmitButton } from '@/components/SubmitButton/SubmitButton';
import { viewAsMemberAction } from '@/features/auth/viewAsActions';

export function ViewAsSwitch({ asMember }: { asMember: boolean }) {
  return (
    <form action={viewAsMemberAction}>
      <input type="hidden" name="on" value={asMember ? '0' : '1'} />
      <SubmitButton variant="ghost" size="sm">
        {asMember ? 'Switch back' : 'View as member'}
      </SubmitButton>
    </form>
  );
}
