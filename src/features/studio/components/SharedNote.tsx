// Warning beside an editor of an item used in more than one place: an edit shows in all of them (G36).
import { Text } from '@/components/ui/mds';

type Props = { uses: number; holder: 'step' | 'lesson' | 'program' };

export function SharedNote({ uses, holder }: Props) {
  if (uses < 2) return null;
  return (
    <Text tone="muted" variant="note">
      {`Used in ${uses} ${holder}s. Changes show in all of them.`}
    </Text>
  );
}
