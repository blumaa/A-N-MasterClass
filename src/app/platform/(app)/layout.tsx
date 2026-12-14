// Admin shell (G1), same frame as Studio: top bar with the account menu, side nav by role.
// Guard: signed out -> sign in, no platform role -> 404. Pages and actions check again.
import { AppNav } from '@/components/AppNav/AppNav';
import { SectionLayout } from '@/components/SectionLayout/SectionLayout';
import { PlatformHeader } from '../PlatformHeader';
import { PLATFORM_ROLE_LABELS } from '@/features/platform/platformRoles';
import { requirePlatformUser } from './guard';
import styles from './layout.module.css';
import { platformNav } from './nav';

export default async function PlatformAppLayout({ children }: { children: React.ReactNode }) {
  const { profile, role } = await requirePlatformUser();
  return (
    <div className={styles.shell}>
      <PlatformHeader account={{ email: profile.email, roleLabel: PLATFORM_ROLE_LABELS[role] }} />
      <SectionLayout edge label="Menu" nav={<AppNav label="Platform" items={platformNav(role)} />}>
        <main>{children}</main>
      </SectionLayout>
    </div>
  );
}
