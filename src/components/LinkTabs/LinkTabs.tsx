// Section tabs as links (settings, events, members, review feed): the current tab is filled and aria-current.
// One tab is no choice, so no bar.
import { TabStrip } from '@/components/TabStrip/TabStrip';
import type { NavItem } from '@/lib/data/types';

type Props = { label: string; tabs: readonly NavItem[]; current: string };

export function LinkTabs(props: Props) {
  return props.tabs.length < 2 ? null : <TabStrip {...props} look="filled" />;
}
