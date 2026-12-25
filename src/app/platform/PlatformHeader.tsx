// Platform top bar (Discover Kinbaku and admin): brand (back to Discover Kinbaku), Home when signed in (G35), Community (hub, G29), optional links,
// then the account menu (who, role, password, sign out) or, signed out, Join free + Sign in.
// Platform host serves no push worker, so sign out is a plain form (not the space SignOutForm).
import type { ReactNode } from 'react';
import { AccountMenu } from '@/components/AccountMenu/AccountMenu';
import { SubmitButton } from '@/components/SubmitButton/SubmitButton';
import { AppLink, ButtonLink } from '@/components/ui/links';
import { PLATFORM_NAME } from '@/config/platform';
import { signOutAction } from '@/features/auth/actions';
import { communityIndexHref } from '@/features/community/paths';
import { platformDiscoverHref, platformHomeHref, platformJoinHref, platformPasswordHref, platformSignInHref } from '@/lib/platformPaths';
import styles from './PlatformHeader.module.css';

/** roleLabel: platform role (super admin, creator); null for buyers (no admin area, no password page). */
type Account = { email: string; roleLabel: string | null };

export function PlatformHeader({ account, children }: { account: Account | null; children?: ReactNode }) {
  return (
    <header className={styles.header}>
      <span className={styles.brand}>
        <AppLink href={platformDiscoverHref} variant="plain">
          {PLATFORM_NAME}
        </AppLink>
      </span>
      <div className={styles.end}>
        {account ? (
          <AppLink href={platformHomeHref} variant="plain">
            Home
          </AppLink>
        ) : null}
        <AppLink href={communityIndexHref} variant="plain">
          Community
        </AppLink>
        {children}
        {account ? (
          <AccountMenu
            name={account.email}
            detail={account.roleLabel ?? undefined}
            signOut={
              <form action={signOutAction}>
                <SubmitButton variant="ghost" size="sm">
                  Sign out
                </SubmitButton>
              </form>
            }
          >
            {account.roleLabel ? (
              <AppLink href={platformPasswordHref} variant="plain">
                Change password
              </AppLink>
            ) : null}
          </AccountMenu>
        ) : (
          <>
            <ButtonLink href={platformJoinHref} size="sm">
              Join free
            </ButtonLink>
            <ButtonLink href={platformSignInHref} variant="secondary" size="sm">
              Sign in
            </ButtonLink>
          </>
        )}
      </div>
    </header>
  );
}
