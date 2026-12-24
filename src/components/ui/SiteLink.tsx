// next/link, except for hand-off routes: those mint a sign-in token per request, so no prefetch.
import NextLink from 'next/link';
import type { ComponentProps } from 'react';
import { isHandoffLink } from '@/lib/routes';

type Props = Omit<ComponentProps<'a'>, 'href'> & { href: string; scroll?: boolean };

export function SiteLink({ scroll, href, ...rest }: Props) {
  return isHandoffLink(href) ? <a href={href} {...rest} /> : <NextLink href={href} scroll={scroll} {...rest} />;
}
