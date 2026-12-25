// Shown to visitors who read a public group (G40): joining is free and needed to take part.
import { ButtonLink } from '@/components/ui/links';
import { Card, CardBody, Inline, Text } from '@/components/ui/mds';
import { platformJoinFor, platformSignInFor } from '@/lib/platformPaths';
import styles from './community.module.css';

/** `path`: this page, to come back to. */
export function VisitorBanner({ path }: { path: string }) {
  return (
    <Card variant="sunken">
      <CardBody>
        <div className={styles.join}>
          <Text>Join free to post, reply and see photos.</Text>
          <Inline gap="tight">
            <ButtonLink href={platformJoinFor(path)} size="sm">
              Join free
            </ButtonLink>
            <ButtonLink href={platformSignInFor(path)} size="sm" variant="ghost">
              Sign in
            </ButtonLink>
          </Inline>
        </div>
      </CardBody>
    </Card>
  );
}
