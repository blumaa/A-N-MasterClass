'use client';
// Space header: name, site nav, messages envelope, notification bell and the visitor's account. Wide screens show the
// links inline and the account in a popover; phones keep the bell and get one Menu button that
// opens a sheet with everything else.
// The layout decides which links a viewer gets; this only arranges them.
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { AppLink, ButtonLink, IconLink } from '@/components/ui/links';
import { messagesHref } from '@/features/community/paths';
import { AccountMenu } from '@/components/AccountMenu/AccountMenu';
import { surface } from '@/components/Look/surface';
import { Button, Sheet, SheetBody, SheetHeader, Text } from '@/components/ui/mds';
import type { HeaderDisplay, NavItem } from '@/lib/data/types';
import { activeNavHref } from '@/lib/nav/activeNav';
import { Counted } from './Counted';
import { NotificationBell } from './NotificationBell';
import styles from './SpaceHeader.module.css';
import type { MenuItem } from './topBarLinks';

/** `messages`: envelope with the unread DM count; null when DMs are off (G30). */
export type HeaderAccount = {
  displayName: string;
  avatarSrc: string | null;
  unread: number;
  messages?: { unread: number } | null;
  links: NavItem[];
};

type Props = {
  spaceName: string;
  /** Uploaded logo. */
  logoSrc?: string | null;
  /** logo: logo alone (name as alt); title: name alone; both: logo then name. No logo = name. */
  headerDisplay?: HeaderDisplay;
  /** null while the space is hidden from this viewer: name only. */
  site: MenuItem[] | null;
  account: HeaderAccount | null;
  signInHref: string | null;
  signOut: ReactNode;
  /** Staff preview switches (G38), before sign out. */
  viewAs?: ReactNode;
};

const pagesUnder = (item: MenuItem): string => item.under ?? item.href;

function Links({ items, className }: { items: MenuItem[]; className: string }) {
  const active = activeNavHref(usePathname(), items.map(pagesUnder));
  return (
    <>
      {items.map((item) => (
        <span key={`${item.href}|${item.label}`} className={className}>
          <AppLink href={item.href} variant="plain" current={pagesUnder(item) === active}>
            {item.label}
          </AppLink>
        </span>
      ))}
    </>
  );
}

function BrandMark({ spaceName, logoSrc, headerDisplay = 'logo' }: Pick<Props, 'spaceName' | 'logoSrc' | 'headerDisplay'>) {
  if (!logoSrc || headerDisplay === 'title') return spaceName;
  if (headerDisplay === 'logo') return <Image src={logoSrc} alt={spaceName} width={160} height={40} className={styles.logo} />;
  return (
    <span className={styles.mark}>
      <Image src={logoSrc} alt="" width={160} height={40} className={styles.logo} />
      {spaceName}
    </span>
  );
}

/** Site links, then account links not already listed (phone sheet). */
const merged = (site: MenuItem[], account: NavItem[]): MenuItem[] => [...site, ...account.filter((a) => !site.some((l) => l.href === a.href))];

function PhoneMenu({ site, account, signInHref, signOut, viewAs }: Omit<Props, 'spaceName' | 'logoSrc' | 'headerDisplay' | 'site'> & { site: MenuItem[] }) {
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
          <div className={styles.panel} onClick={close}>
            <Links items={account ? merged(site, account.links) : site} className={styles.row} />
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

export function SpaceHeader({ spaceName, logoSrc, headerDisplay, site, account, signInHref, signOut, viewAs }: Props) {
  if (!site) {
    return (
      <header className={surface('head', styles.header)}>
        <Text as="span" className={styles.brand}>
          <BrandMark spaceName={spaceName} logoSrc={logoSrc} headerDisplay={headerDisplay} />
        </Text>
      </header>
    );
  }
  return (
    <header className={surface('head', styles.header)}>
      <span className={styles.brand}>
        <AppLink href="/" variant="plain">
          <BrandMark spaceName={spaceName} logoSrc={logoSrc} headerDisplay={headerDisplay} />
        </AppLink>
      </span>
      <div className={styles.end}>
        <nav aria-label="Main" className={styles.wide}>
          <Links items={site} className={styles.item} />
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
              <Links items={account.links} className={styles.row} />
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
