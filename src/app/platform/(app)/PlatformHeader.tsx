// Platform top bar: brand, then the account menu (who is signed in, role, password, sign out).
// Platform host serves no push worker, so sign out is a plain form (not the space SignOutForm).
import { AccountMenu } from '@/components/AccountMenu/AccountMenu';
import { SubmitButton } from '@/components/SubmitButton/SubmitButton';
import { AppLink } from '@/components/ui/links';
import { signOutAction } from '@/features/auth/actions';
import { platformHomeHref, platformPasswordHref } from '@/lib/platformPaths';
import styles from './PlatformHeader.module.css';

export function PlatformHeader({ email, roleLabel }: { email: string; roleLabel: string }) {
  return (
    <header className={styles.header}>
      <span className={styles.brand}>
        <AppLink href={platformHomeHref} variant="plain">
          Platform
        </AppLink>
      </span>
      <AccountMenu
        name={email}
        detail={roleLabel}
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
    </header>
  );
}
