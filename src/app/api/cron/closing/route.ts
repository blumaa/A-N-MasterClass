// Daily (vercel.json): every closed organization (G50) - charges not stopped yet, members not told yet.
// GET with `Authorization: Bearer <CRON_SECRET>`. One organization's failure never stops the next.
import type { NextRequest } from 'next/server';
import { finishClosing } from '@/app/platform/finishClosing';
import { cronSecret } from '@/config/cron';
import { runCron } from '@/lib/cron/runCron';
import { getServiceRepo } from '@/lib/data/getRepo';

export const maxDuration = 300;

export async function GET(req: NextRequest) {
  return runCron(req.headers.get('authorization'), cronSecret(), async () => {
    const total = { running: 0, untold: 0, failed: 0 };
    for (const closing of await getServiceRepo().closings()) {
      try {
        const left = await finishClosing(closing);
        total.running += left.running;
        total.untold += left.untold;
      } catch (err) {
        total.failed += 1;
        console.error('closing not finished', { organizationId: closing.organizationId, err });
      }
    }
    return total;
  });
}
