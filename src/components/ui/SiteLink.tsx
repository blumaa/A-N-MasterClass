// next/link, except for hand-off routes: those mint a sign-in token per request, so no prefetch.
// Holds the line that shows while the next page loads.
import NextLink from 'next/link';
import type { ComponentProps } from 'react';
import { isHandoffLink } from '@/lib/routes';
import { LinkPending } from './LinkPending';

type Props = Omit<ComponentProps<'a'>, 'href'> & { href: string; scroll?: boolean };

export function SiteLink({ scroll, href, children, ...rest }: Props) {
  if (isHandoffLink(href)) {
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <NextLink href={href} scroll={scroll} {...rest}>
      {children}
      <LinkPending />
    </NextLink>
  );
}
