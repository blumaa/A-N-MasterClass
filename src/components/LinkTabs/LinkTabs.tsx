// Section tabs as links (settings, events, members): the current tab is filled and aria-current.
// One tab is no choice, so no bar.
import { ButtonLink } from '@/components/ui/links';
import { Inline } from '@/components/ui/mds';
import type { NavItem } from '@/lib/data/types';

type Props = { label: string; tabs: readonly NavItem[]; current: string };

export function LinkTabs({ label, tabs, current }: Props) {
  if (tabs.length < 2) return null;
  return (
    <nav aria-label={label}>
      <Inline gap="tight">
        {tabs.map((t) => {
          const on = t.href === current;
          return (
            <ButtonLink key={t.href} href={t.href} size="sm" variant={on ? 'primary' : 'ghost'} current={on}>
              {t.label}
            </ButtonLink>
          );
        })}
      </Inline>
    </nav>
  );
}
