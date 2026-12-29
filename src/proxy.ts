import { NextResponse, type NextRequest } from 'next/server';
import { dataSource } from '@/config/dataSource';
import { platformHost } from '@/config/platform';
import { refreshSession } from '@/lib/supabase/proxySession';
import { findHost } from '@/lib/tenancy/findHost';
import { requestHost } from '@/lib/tenancy/requestHost';
import { routeHost, SERVED_SPACE_HEADER, servedSlug } from '@/lib/tenancy/routeHost';

const keepCookies = (response: NextResponse) => response;

// Forms sent from an old address still arrive; only visits move.
const isVisit = (request: NextRequest) => request.method === 'GET' || request.method === 'HEAD';

// 1. Refresh the Supabase session (cookies per host, G2). 2. Host -> space rewrite: platform host,
// <slug>.<platform>, or a custom domain from space_domains. 3. An old custom domain sends visits to the main one.
export async function proxy(request: NextRequest) {
  const withSession = dataSource() === 'supabase' ? await refreshSession(request) : keepCookies;

  const route = await routeHost(requestHost(request.headers), request.nextUrl.pathname, platformHost(), findHost);
  if ('notFound' in route) return withSession(new NextResponse(null, { status: 404 }));

  if (route.movedTo && isVisit(request)) {
    const { pathname, search } = request.nextUrl;
    return withSession(NextResponse.redirect(`https://${route.movedTo}${pathname}${search}`));
  }

  const url = request.nextUrl.clone();
  url.pathname = route.rewrite;
  // Forward the (possibly refreshed) request cookies to the rewritten route.
  const headers = new Headers(request.headers);
  headers.set(SERVED_SPACE_HEADER, servedSlug(route));
  return withSession(NextResponse.rewrite(url, { request: { headers } }));
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
