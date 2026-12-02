// One toggle per emoji in use (count shown, the viewer's own highlighted) + an add-reaction picker.
import { ActionForm, type FormAction } from '@/components/ActionForm/ActionForm';
import type { ReactionCount } from '../api/present';
import { ReactionPicker } from './ReactionPicker';
import styles from './community.module.css';

type Props = {
  action: FormAction;
  targetType: 'post' | 'comment';
  targetId: string;
  reactions: readonly ReactionCount[];
  enabled: boolean;
};

export function ReactionBar({ action, targetType, targetId, reactions, enabled }: Props) {
  if (!enabled) {
    if (reactions.length === 0) return null;
    return (
      <div className={styles.reactions}>
        {reactions.map((r) => (
          <span key={r.emoji}>{`${r.emoji} ${r.count}`}</span>
        ))}
      </div>
    );
  }
  return (
    <div className={styles.reactions}>
      {reactions.map((r) => (
        <ActionForm
          key={r.emoji}
          action={action}
          inline
          variant={r.mine ? 'secondary' : 'ghost'}
          submit={`${r.emoji} ${r.count}`}
          fields={{ op: 'react', targetType, targetId, emoji: r.emoji, on: String(!r.mine) }}
        />
      ))}
      <ReactionPicker action={action} targetType={targetType} targetId={targetId} />
    </div>
  );
}
