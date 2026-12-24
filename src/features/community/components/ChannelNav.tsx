// Channel list of one community (side nav, forum only, G30): chat, private and read-only channels
// are labelled; one group per access group (G31: Public, then each space). Events, Members, Messages and Moderation live in the top bar.
import { NavLink } from '@/components/ui/links';
import { SideNav, SideNavGroup } from '@/components/ui/mds';
import type { Channel } from '@/lib/data/types';
import type { ChannelSection } from '../api/channelSections';
import { channelHref } from '../paths';

type Props = { community: string; title: string; sections: readonly ChannelSection[]; activeId: string };

export const channelLabel = (c: Channel): string => {
  const tags = [c.kind === 'chat' ? 'chat' : null, c.privacy === 'private' ? 'private' : null, c.readOnly ? 'read only' : null].filter(
    (t) => t !== null,
  );
  return tags.length === 0 ? c.title : `${c.title} (${tags.join(', ')})`;
};

export function ChannelNav({ community, title, sections, activeId }: Props) {
  return (
    <SideNav label={title}>
      {sections.map((s) => (
        <SideNavGroup key={s.id} label={s.label ?? undefined}>
          {s.channels.map((c) => (
            <NavLink key={c.id} href={channelHref(community, c.id)} label={channelLabel(c)} active={c.id === activeId} />
          ))}
        </SideNavGroup>
      ))}
    </SideNav>
  );
}
