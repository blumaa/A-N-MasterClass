// One-click unsubscribe of mail programs (RFC 8058): they POST here, no session. A person who opens
// the address gets the page with the button instead.
import { NextResponse, type NextRequest } from 'next/server';
import { stopClubEmail } from '@/features/clubs/api/unsubscribe';
import { clubUnsubscribeHref } from '@/features/clubs/paths';
import { getServiceRepo } from '@/lib/data/getRepo';
import { emailLinkSecret } from '@/lib/email/mailers';
import { headersOrigin } from '@/lib/tenancy/origin';

const tokenOf = (req: NextRequest): string => req.nextUrl.searchParams.get('token') ?? '';

export function GET(req: NextRequest) {
  return NextResponse.redirect(`${headersOrigin(req.headers)}${clubUnsubscribeHref(tokenOf(req))}`, 303);
}

export async function POST(req: NextRequest) {
  const secret = emailLinkSecret();
  const stopped = secret !== null && (await stopClubEmail(getServiceRepo(), tokenOf(req), secret));
  return new Response(null, { status: stopped ? 200 : 400 });
}
