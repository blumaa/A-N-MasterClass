'use client';
// next/link, except for hand-off routes: those mint a sign-in token per request, so no prefetch.
// Unsaved work on the page: asks before it leaves (leaveGuard).
import NextLink from 'next/link';
import type { ComponentProps } from 'react';
import { askFirst } from '@/components/forms/leaveGuard';
import { isHandoffLink } from '@/lib/routes';

type Props = Omit<ComponentProps<'a'>, 'href'> & { href: string; scroll?: boolean };

export function SiteLink({ scroll, href, ...rest }: Props) {
  if (isHandoffLink(href)) return <a href={href} {...rest} />;
  return (
    <NextLink
      href={href}
      scroll={scroll}
      onNavigate={(e) => {
        if (askFirst(href, scroll)) e.preventDefault();
      }}
      {...rest}
    />
  );
}
