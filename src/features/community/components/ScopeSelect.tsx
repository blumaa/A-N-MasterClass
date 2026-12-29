// Which dates of a series an edit or cancel touches (Kajabi scopes).
import { ChoiceSelect } from '@/components/fields/fields';
import { SESSION_SCOPES } from '../api/meetupSessions';

export function ScopeSelect({ noun = 'event' }: { noun?: string }) {
  const labels = { this: `This ${noun} only`, following: `This and following ${noun}s`, all: `All ${noun}s` };
  return <ChoiceSelect name="scope" label="Apply to" value="this" options={SESSION_SCOPES} labels={labels} />;
}
