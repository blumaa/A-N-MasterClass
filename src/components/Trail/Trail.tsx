// "You are here" strip under the site header: site name, then the area the page is in. The page's own title follows below.
import { AppLink } from '@/components/ui/links';
import { Container } from '@/components/ui/mds';
import styles from './Trail.module.css';

type Props = {
  site: string;
  area: string;
  /** Page of the area; null = none, or this is that page. */
  areaHref: string | null;
};

export function Trail({ site, area, areaHref }: Props) {
  return (
    <nav aria-label="You are here" className={styles.strip}>
      <Container width="wide">
        <ol className={styles.steps}>
          <li className={styles.step}>
            <AppLink href="/" variant="plain">
              {site}
            </AppLink>
          </li>
          <li className={styles.step}>
            <span className={styles.here}>
              {areaHref ? (
                <AppLink href={areaHref} variant="plain">
                  {area}
                </AppLink>
              ) : (
                area
              )}
            </span>
          </li>
        </ol>
      </Container>
    </nav>
  );
}
