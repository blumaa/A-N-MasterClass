'use client';
// Site header: name, main menu, messages envelope, notification bell and the visitor's account. Wide screens show the
// links inline and the account in a popover; phones keep the bell and get one Menu button that
// opens a sheet with everything else.
// The layout decides which links a viewer gets; this only arranges them.
import { useState, type CSSProperties, type ReactNode } from 'react';
import { AppLink, ButtonLink, IconLink } from '@/components/ui/links';
import { messagesHref } from '@/features/community/paths';
import { AccountMenu } from '@/components/AccountMenu/AccountMenu';
import { surface } from '@/components/Look/surface';
import { BrandMark, type Brand } from '@/components/SpaceMenu/BrandMark';
import { MenuLinks } from '@/components/SpaceMenu/MenuLinks';
import { Button, Sheet, SheetBody, SheetHeader, Text } from '@/components/ui/mds';
import type { NavItem } from '@/lib/data/types';
import { Counted } from './Counted';
import { NotificationBell } from './NotificationBell';
import styles from './SpaceHeader.module.css';
import type { LookId } from '@/tokens/looks';

/** `messages`: envelope with the unread DM count; null when DMs are off (G30). */
export type HeaderAccount = {
  displayName: string;
  avatarSrc: string | null;
  unread: number;
  messages?: { unread: number } | null;
  links: NavItem[];
};

type Props = {
  brand: Brand;
  brandHref: string;
  /** Look of the site the bar belongs to, also inside a space with another look. */
  look?: { id: LookId; vars: Record<string, string> };
  /** null while the space is hidden from this viewer: name only. */
  site: NavItem[] | null;
  account: HeaderAccount | null;
  signInHref: string | null;
  signOut: ReactNode;
  /** Staff preview switches (G38), before sign out. */
  viewAs?: ReactNode;
};

/** Site links, then account links not already listed (phone sheet). */
const merged = (site: NavItem[], account: NavItem[]): NavItem[] => [...site, ...account.filter((a) => !site.some((l) => l.href === a.href))];

function PhoneMenu({ site, account, signInHref, signOut, viewAs }: Pick<Props, 'account' | 'signInHref' | 'signOut' | 'viewAs'> & { site: NavItem[] }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <Button variant="ghost" size="sm" aria-expanded={open} onClick={() => setOpen(true)}>
        Menu
      </Button>
      <Sheet open={open} onClose={close} label="Menu">
        <SheetHeader onClose={close} closeLabel="Close menu">
          Menu
        </SheetHeader>
        <SheetBody>
          <div className={`${styles.panel} ${styles.sheet}`} onClick={close}>
            <MenuLinks items={account ? merged(site, account.links) : site} className={styles.row} />
            {account ? (
              <>
                {viewAs}
                {signOut}
              </>
            ) : signInHref ? <ButtonLink href={signInHref}>Sign in</ButtonLink> : null}
          </div>
        </SheetBody>
      </Sheet>
    </>
  );
}

export function SpaceHeader({ brand, brandHref, look, site, account, signInHref, signOut, viewAs }: Props) {
  const bar = { className: surface('head', styles.header), 'data-look': look?.id, style: look?.vars as CSSProperties | undefined };
  if (!site) {
    return (
      <header {...bar}>
        <Text as="span" className={styles.brand}>
          <BrandMark {...brand} />
        </Text>
      </header>
    );
  }
  return (
    <header {...bar}>
      <span className={styles.brand}>
        <AppLink href={brandHref} variant="plain">
          <BrandMark {...brand} />
        </AppLink>
      </span>
      <div className={styles.end}>
        <nav aria-label="Main" className={styles.wide}>
          <MenuLinks items={site} className={styles.item} />
        </nav>
        {account?.messages ? (
          <Counted count={account.messages.unread}>
            <IconLink
              href={messagesHref}
              icon="mail"
              label={account.messages.unread > 0 ? `Messages, ${account.messages.unread} unread` : 'Messages'}
            />
          </Counted>
        ) : null}
        {account ? <NotificationBell unread={account.unread} /> : null}
        <div className={styles.wide}>
          {account ? (
            <AccountMenu
              name={account.displayName}
              avatarSrc={account.avatarSrc}
              signOut={
                <>
                  {viewAs}
                  {signOut}
                </>
              }
            >
              <MenuLinks items={account.links} className={styles.row} />
            </AccountMenu>
          ) : signInHref ? (
            <ButtonLink href={signInHref} variant="secondary">
              Sign in
            </ButtonLink>
          ) : null}
        </div>
        <div className={styles.narrow}>
          <PhoneMenu site={site} account={account} signInHref={signInHref} signOut={signOut} viewAs={viewAs} />
        </div>
      </div>
    </header>
  );
}
