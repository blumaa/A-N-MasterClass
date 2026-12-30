'use client';
// next/link, except for hand-off routes: those mint a sign-in token per request, so no prefetch.
// Unsaved work on the page: asks before it leaves (leaveGuard).
// Holds the line that shows while the next page loads.
import NextLink from 'next/link';
import type { ComponentProps } from 'react';
import { askFirst } from '@/components/forms/leaveGuard';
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
    <NextLink
      href={href}
      scroll={scroll}
      onNavigate={(e) => {
        if (askFirst(href, scroll)) e.preventDefault();
      }}
      {...rest}
    >
      {children}
      <LinkPending />
    </NextLink>
  );
}
