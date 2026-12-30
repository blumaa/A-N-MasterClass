// Shown to visitors who read a public group (G40): joining is free and needed to take part.
import { ButtonLink } from '@/components/ui/links';
import { Card, CardBody, Inline, Text } from '@/components/ui/mds';
import { joinFor } from '@/lib/organizationPaths';
import { signInFor } from '@/lib/routes';
import styles from './community.module.css';

/** `path`: this page, to come back to. */
export function VisitorBanner({ path }: { path: string }) {
  return (
    <Card variant="sunken">
      <CardBody>
        <div className={styles.join}>
          <Text>Join free to post, reply and see photos.</Text>
          <Inline gap="tight" wrap>
            <ButtonLink href={joinFor(path)} size="sm">
              Join free
            </ButtonLink>
            <ButtonLink href={signInFor(path)} size="sm" variant="ghost">
              Sign in
            </ButtonLink>
          </Inline>
        </div>
      </CardBody>
    </Card>
  );
}
