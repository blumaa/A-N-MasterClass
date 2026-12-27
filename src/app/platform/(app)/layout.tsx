// Admin shell (G1), same frame as Studio: top bar with the account menu, side nav.
// Guard: signed out -> sign in, not a platform admin -> 404. Pages and actions check again.
import { AppNav } from '@/components/AppNav/AppNav';
import { SectionLayout } from '@/components/SectionLayout/SectionLayout';
import { PlatformHeader } from '../PlatformHeader';
import { requirePlatformAdmin } from './guard';
import styles from './layout.module.css';
import { PLATFORM_NAV } from './nav';

export default async function PlatformAppLayout({ children }: { children: React.ReactNode }) {
  const { email } = await requirePlatformAdmin();
  return (
    <div className={styles.shell}>
      <PlatformHeader account={{ email, roleLabel: 'Platform admin' }} />
      <SectionLayout edge label="Menu" nav={<AppNav label="Platform" items={PLATFORM_NAV} />}>
        <main>{children}</main>
      </SectionLayout>
    </div>
  );
}
