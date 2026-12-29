// Channel list of one community (side nav, forum only, G30): chat, private and read-only channels
// are labelled; one group per access group (G31: Public, then each space). Events, Members, Messages and Moderation live in the top bar.
import { NavLink } from '@/components/ui/links';
import { SideNav, SideNavGroup } from '@/components/ui/mds';
import type { Channel } from '@/lib/data/types';
import type { ChannelSection } from '../api/channelSections';
import { channelHref } from '../paths';

type Props = { community: string; title: string; sections: readonly ChannelSection[]; activeId: string };

/** Quiet words after the title: what is different about this group. */
export const groupNote = (c: Channel): string =>
  [c.privacy === 'private' ? 'private' : null, c.kind === 'chat' ? 'chat' : null, c.readOnly ? 'read only' : null].filter((t) => t !== null).join(', ');

/** Titles used in more than one section: those links also name their section. */
const sharedTitles = (sections: readonly ChannelSection[]): ReadonlySet<string> => {
  const all = sections.flatMap((s) => [...new Set(s.channels.map((c) => c.title))]);
  return new Set(all.filter((t, i) => all.indexOf(t) !== i));
};

export function ChannelNav({ community, title, sections, activeId }: Props) {
  const shared = sharedTitles(sections);
  return (
    <SideNav label={title}>
      {sections.map((s) => (
        <SideNavGroup key={s.id} label={s.label ?? undefined}>
          {s.channels.map((c) => (
            <NavLink key={c.id} href={channelHref(community, c.id)} label={s.label && shared.has(c.title) ? `${c.title} · ${s.label}` : c.title} note={groupNote(c)} active={c.id === activeId} />
          ))}
        </SideNavGroup>
      ))}
    </SideNav>
  );
}
