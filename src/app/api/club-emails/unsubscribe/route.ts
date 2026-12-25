// One-click unsubscribe of mail programs (RFC 8058): they POST here, no session. A person who opens
// the address gets the page with the button instead.
import { NextResponse, type NextRequest } from 'next/server';
import { platformHost } from '@/config/platform';
import { stopClubEmail } from '@/features/clubs/api/unsubscribe';
import { clubUnsubscribeHref } from '@/features/clubs/paths';
import { getServiceRepo } from '@/lib/data/getRepo';
import { emailSetup } from '@/lib/email/emailSetup';
import { headersOrigin, platformOrigin } from '@/lib/tenancy/origin';

const tokenOf = (req: NextRequest): string => req.nextUrl.searchParams.get('token') ?? '';

export function GET(req: NextRequest) {
  return NextResponse.redirect(`${platformOrigin(headersOrigin(req.headers), platformHost())}${clubUnsubscribeHref(tokenOf(req))}`, 303);
}

export async function POST(req: NextRequest) {
  const setup = emailSetup();
  const stopped = setup !== null && (await stopClubEmail(getServiceRepo(), tokenOf(req), setup.secret));
  return new Response(null, { status: stopped ? 200 : 400 });
}
