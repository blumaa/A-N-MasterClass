'use client';
// Space header: name, site nav, notification bell and the visitor's account. Wide screens show the
// links inline and the account in a popover; phones keep the bell and get one Menu button that
// opens a sheet with everything else.
// The layout decides which links a viewer gets; this only arranges them.
import Image from 'next/image';
import { useRef, useState, type ReactNode } from 'react';
import { AppLink, ButtonLink } from '@/components/ui/links';
import { Avatar, Button, Popover, PopoverBody, Sheet, SheetBody, SheetHeader, Text } from '@/components/ui/mds';
import type { HeaderDisplay, NavItem } from '@/lib/data/types';
import { NotificationBell } from './NotificationBell';
import styles from './SpaceHeader.module.css';

export type HeaderAccount = { displayName: string; avatarSrc: string | null; unread: number; links: NavItem[] };

type Props = {
  spaceName: string;
  /** Uploaded logo. */
  logoSrc?: string | null;
  /** logo: logo alone (name as alt); title: name alone; both: logo then name. No logo = name. */
  headerDisplay?: HeaderDisplay;
  /** null while the space is hidden from this viewer: name only. */
  site: NavItem[] | null;
  account: HeaderAccount | null;
  signInHref: string | null;
  signOut: ReactNode;
};

function Links({ items, className }: { items: NavItem[]; className: string }) {
  return (
    <>
      {items.map((item) => (
        <span key={`${item.href}|${item.label}`} className={className}>
          <AppLink href={item.href} variant="plain">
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
const merged = (site: NavItem[], account: NavItem[]): NavItem[] => [...site, ...account.filter((a) => !site.some((l) => l.href === a.href))];

function AccountPopover({ account, signOut }: { account: HeaderAccount; signOut: ReactNode }) {
  const anchor = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <Button ref={anchor} variant="ghost" size="sm" aria-expanded={open} aria-label={`Account: ${account.displayName}`} onClick={() => setOpen((v) => !v)}>
        <Avatar name={account.displayName} src={account.avatarSrc ?? undefined} size="sm" decorative />
      </Button>
      <Popover open={open} onClose={close} anchorRef={anchor} label="Account" placement="bottom-end">
        <PopoverBody>
          {/* A click on any link inside navigates; close so the panel does not linger. */}
          <div className={styles.panel} onClick={close}>
            <Text variant="note" tone="muted">
              {account.displayName}
            </Text>
            <Links items={account.links} className={styles.row} />
            {signOut}
          </div>
        </PopoverBody>
      </Popover>
    </>
  );
}

function PhoneMenu({ site, account, signInHref, signOut }: Omit<Props, 'spaceName' | 'logoSrc' | 'headerDisplay' | 'site'> & { site: NavItem[] }) {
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
            {account ? signOut : signInHref ? <ButtonLink href={signInHref}>Sign in</ButtonLink> : null}
          </div>
        </SheetBody>
      </Sheet>
    </>
  );
}

export function SpaceHeader({ spaceName, logoSrc, headerDisplay, site, account, signInHref, signOut }: Props) {
  if (!site) {
    return (
      <header className={styles.header}>
        <Text as="span" className={styles.brand}>
          <BrandMark spaceName={spaceName} logoSrc={logoSrc} headerDisplay={headerDisplay} />
        </Text>
      </header>
    );
  }
  return (
    <header className={styles.header}>
      <span className={styles.brand}>
        <AppLink href="/" variant="plain">
          <BrandMark spaceName={spaceName} logoSrc={logoSrc} headerDisplay={headerDisplay} />
        </AppLink>
      </span>
      <div className={styles.end}>
        <nav aria-label="Main" className={styles.wide}>
          <Links items={site} className={styles.item} />
        </nav>
        {account ? <NotificationBell unread={account.unread} /> : null}
        <div className={styles.wide}>
          {account ? (
            <AccountPopover account={account} signOut={signOut} />
          ) : signInHref ? (
            <ButtonLink href={signInHref} variant="secondary">
              Sign in
            </ButtonLink>
          ) : null}
        </div>
        <div className={styles.narrow}>
          <PhoneMenu site={site} account={account} signInHref={signInHref} signOut={signOut} />
        </div>
      </div>
    </header>
  );
}
