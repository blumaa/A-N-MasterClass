// Admin top bar: brand, then the account menu (who, role, password, sign out).
// Platform host serves no push worker, so sign out is a plain form (not the space SignOutForm).
import { AccountMenu } from '@/components/AccountMenu/AccountMenu';
import { SubmitButton } from '@/components/SubmitButton/SubmitButton';
import { AppLink } from '@/components/ui/links';
import { PLATFORM_NAME } from '@/config/platform';
import { signOutAction } from '@/features/auth/actions';
import { platformAdminHref, platformPasswordHref } from '@/lib/platformPaths';
import styles from './PlatformHeader.module.css';

export function PlatformHeader({ account }: { account: { email: string; roleLabel: string } }) {
  return (
    <header className={styles.header}>
      <span className={styles.brand}>
        <AppLink href={platformAdminHref} variant="plain">
          {PLATFORM_NAME}
        </AppLink>
      </span>
      <div className={styles.end}>
        <AccountMenu
          name={account.email}
          detail={account.roleLabel}
          signOut={
            <form action={signOutAction}>
              <SubmitButton variant="ghost" size="sm">
                Sign out
              </SubmitButton>
            </form>
          }
        >
          <AppLink href={platformPasswordHref} variant="plain">
            Change password
          </AppLink>
        </AccountMenu>
      </div>
    </header>
  );
}
