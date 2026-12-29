// Scheduled Storage cleanup: GET with `Authorization: Bearer <CRON_SECRET>` (Vercel Cron or any scheduler).
import type { NextRequest } from 'next/server';
import { cronSecret } from '@/config/cron';
import { runCron } from '@/lib/cron/runCron';
import { cleanupStorage } from '@/lib/storage/cleanup';

export async function GET(req: NextRequest) {
  return runCron(req.headers.get('authorization'), cronSecret(), cleanupStorage);
}
