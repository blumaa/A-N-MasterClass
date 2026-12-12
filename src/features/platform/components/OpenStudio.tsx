// Open Studio on a space in a new tab, signed in there: the platform route hands the session over.
import { ButtonLink } from '@/components/ui/links';
import { platformOpenStudioHref } from '@/lib/platformPaths';

export function OpenStudio({ slug }: { slug: string }) {
  return (
    <ButtonLink href={platformOpenStudioHref(slug)} newTab>
      Open Studio
    </ButtonLink>
  );
}
