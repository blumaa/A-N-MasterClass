// Signed-out platform pages: brand bar and one centred panel.
import { AppLink } from '@/components/ui/links';
import { Container } from '@/components/ui/mds';
import { PLATFORM_NAME } from '@/config/platform';
import { platformDiscoverHref } from '@/lib/platformPaths';
import styles from './layout.module.css';

export default function PlatformAuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className={styles.header}>
        <span className={styles.brand}>
          <AppLink href={platformDiscoverHref} variant="plain">
            {PLATFORM_NAME}
          </AppLink>
        </span>
      </header>
      <Container width="wide">
        <main className={styles.main}>{children}</main>
      </Container>
    </>
  );
}
