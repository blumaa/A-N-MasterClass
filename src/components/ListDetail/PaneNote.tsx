// What the pane beside a list says when no item is in it.
import { EmptyState } from '@/components/ui/mds';

/** Nothing picked yet. `what`: "a step". */
export function PickOne({ what }: { what: string }) {
  return <EmptyState level={2} title="Nothing open" description={`Pick ${what} from the list to see and edit it here.`} />;
}

/** The open item was removed, or its address is wrong. The list stays. */
export function ItemGone() {
  return <EmptyState level={2} title="It is not here" description="It was removed, or the address is wrong. Pick another one from the list." />;
}
