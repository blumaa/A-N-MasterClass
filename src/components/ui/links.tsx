'use client';
// MDS polymorphic `as` takes a component; functions cannot cross the server/client
// boundary, so SiteLink (next/link, or plain <a> for hand-offs) is bound here.
import { usePathname } from 'next/navigation';
import type { ComponentProps, ReactNode } from 'react';
import { SiteLink } from './SiteLink';
import styles from './links.module.css';
import { Button, Icon, Link, ListItem, SideNavItem, Text, VisuallyHidden } from '@mond-design-system/react';

type Common = { href: string; children: ReactNode };

/** Read after a new-tab link's text: a new tab is a context change a reader cannot see coming. */
const NEW_TAB_LABEL = 'opens in new tab';

/** The page itself, or a tab under it: "/clubs/1" and "/clubs/1/members". */
export const isAtOrUnder = (path: string, href: string): boolean => path === href || path.startsWith(`${href}/`);

/** Link to an item that opens in the pane beside its list (ListDetail): marks itself while open, the list does not jump. */
function PaneLink(props: ComponentProps<typeof SiteLink>) {
  const open = isAtOrUnder(usePathname() ?? '', props.href);
  return <SiteLink {...props} scroll={false} aria-current={open ? 'page' : undefined} />;
}

export function AppLink({
  href,
  children,
  variant,
  current,
  newTab,
  pane,
}: Common & { variant?: 'inline' | 'standalone' | 'plain'; current?: boolean; newTab?: boolean; /** Opens beside the list. */ pane?: boolean }) {
  return (
    <Link
      as={pane ? PaneLink : SiteLink}
      href={href}
      variant={variant}
      // Links inside a sentence keep their own size: a bigger area would cover the next line.
      className={variant === 'plain' || variant === 'standalone' ? styles.tap : undefined}
      aria-current={current ? 'page' : undefined}
      external={newTab}
      externalLabel={newTab ? NEW_TAB_LABEL : undefined}
    >
      {children}
    </Link>
  );
}

/** Button-styled link. `download` = file from a route handler: a plain <a download>, since
 *  client navigation cannot open a file. */
export function ButtonLink({
  href,
  children,
  variant = 'primary',
  size,
  onMedia,
  download,
  current,
  newTab,
}: Common & {
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  onMedia?: boolean;
  download?: boolean;
  /** Marks the current page (tabs). */
  current?: boolean;
  /** Opens in a new tab (plain <a>, like MDS Link `external`). */
  newTab?: boolean;
}) {
  // MDS types Button as a <button>; with `href` it renders an <a> and forwards the rest.
  const file = download ? { download: true } : {};
  const tab = newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {};
  return (
    <Button
      as={download || newTab ? undefined : SiteLink}
      href={href}
      variant={variant}
      size={size}
      onMedia={onMedia}
      aria-current={current ? 'page' : undefined}
      {...file}
      {...tab}
    >
      {children}
      {newTab ? <VisuallyHidden> {NEW_TAB_LABEL}</VisuallyHidden> : null}
    </Button>
  );
}

/** Icon-only button-styled link; `label` is its accessible name. `keepScroll` = same page, other view
 *  (month arrows): no jump to the top. */
export function IconLink({ href, icon, label, keepScroll }: { href: string; icon: string; label: string; keepScroll?: boolean }) {
  const scroll = keepScroll ? { scroll: false } : {};
  return (
    <Button as={SiteLink} href={href} {...scroll} variant="ghost" size="sm" iconOnly aria-label={label}>
      <Icon name={icon} />
    </Button>
  );
}

/** The one "go up a level" link on editor pages. `children` names the parent page. */
export function BackLink({ href, children }: { href: string; children: string }) {
  return (
    // The span keeps the button its own width inside a stretching Stack.
    <span>
      <ButtonLink href={href} variant="ghost" size="sm">
        {`Back to ${children}`}
      </ButtonLink>
    </span>
  );
}

/** `note`: quiet words after the label (e.g. "private"), part of the link's name. */
export function NavLink({ href, label, note, active }: { href: string; label: string; note?: string; active?: boolean }) {
  const text = note ? (
    <>
      {label}{' '}
      <Text as="span" variant="meta" tone="muted">
        {note}
      </Text>
    </>
  ) : (
    label
  );
  return <SideNavItem as={SiteLink} href={href} label={text} active={active} />;
}

export function LinkRow({
  href,
  title,
  description,
  leading,
  trailing,
  actions,
  pane,
}: {
  href: string;
  title: ReactNode;
  description?: ReactNode;
  /** Icon or small picture before the title. */
  leading?: ReactNode;
  /** Read-only facts; part of the link. */
  trailing?: ReactNode;
  /** Controls beside the link. */
  actions?: ReactNode;
  /** Opens beside the list. */
  pane?: boolean;
}) {
  return (
    <ListItem
      as={pane ? PaneLink : SiteLink}
      className={pane ? styles.paneRow : undefined}
      href={href}
      title={title}
      description={description}
      leading={leading}
      trailing={trailing}
      actions={actions}
    />
  );
}
