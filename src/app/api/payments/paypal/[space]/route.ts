// PayPal webhook per space: https://<platform>/api/payments/paypal/<space slug> (G28).
// The raw text goes to verification untouched; PayPal signs the body exactly as sent.
import type { NextRequest } from 'next/server';
import { receiveWebhook } from '@/features/checkout/api/webhook';
import { mailBuyer } from '@/features/checkout/mailBuyer';
import { getServiceRepo } from '@/lib/data/getRepo';
import { spaceProvider } from '@/lib/payments/spaceProvider';

export async function POST(req: NextRequest, ctx: RouteContext<'/api/payments/paypal/[space]'>) {
  const { space } = await ctx.params;
  const status = await receiveWebhook(getServiceRepo(), spaceProvider, space, req.headers, await req.text(), new Date(), mailBuyer);
  return new Response(null, { status });
}
