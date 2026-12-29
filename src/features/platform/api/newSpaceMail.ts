// Tells the platform owners about a space an organization's admin made (G48). No approval: news only.
import { PLATFORM_NAME } from '@/config/platform';
import type { Repo } from '@/lib/data/repo';
import { renderEmail } from '@/lib/email/layout';
import type { Mail } from '@/lib/email/mail';
import { platformSpaceHref } from '@/lib/platformPaths';

export type NewSpace = { name: string; slug: string; organization: string; by: string };

export async function newSpaceMails(repo: Repo, platformOrigin: string, space: NewSpace): Promise<Mail[]> {
  const content = renderEmail({
    heading: `New space: ${space.name}`,
    body: `${space.by} made it in ${space.organization}. It is a draft.\n\nIt needs a web address before it can be published.`,
    button: { href: platformOrigin + platformSpaceHref(space.slug), label: 'Open the space' },
    footer: { note: `You get this because you run ${PLATFORM_NAME}.` },
  });
  const owners = (await repo.platformPeople()).filter((p) => p.isPlatformAdmin);
  return owners.map((p) => ({ fromName: PLATFORM_NAME, to: p.email, subject: `New space: ${space.name}`, ...content }));
}
