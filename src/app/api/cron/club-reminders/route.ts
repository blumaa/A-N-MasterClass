// Daily club job (vercel.json): ends paid memberships whose access ended (G44), sends meeting reminders.
// GET with `Authorization: Bearer <CRON_SECRET>`.
// Looks 26 hours ahead: the daily call may come up to an hour late. Each date is claimed per person,
// so the overlap never emails twice.
import type { NextRequest } from 'next/server';
import { cronSecret } from '@/config/cron';
import { clubMailerOf } from '@/features/clubs/clubMailer';
import { sendClubReminders } from '@/features/clubs/api/reminders';
import { clubMeetingDates } from '@/features/community/api/clubMeetings';
import { runCron } from '@/lib/cron/runCron';
import { getServiceRepo } from '@/lib/data/getRepo';
import { emailSetup } from '@/lib/email/emailSetup';

export const maxDuration = 300;

const AHEAD_MS = 26 * 60 * 60 * 1000;

export async function GET(req: NextRequest) {
  return runCron(req.headers.get('authorization'), cronSecret(), async () => {
    const service = getServiceRepo();
    const ended = await service.dropEndedClubMembers();
    if (!emailSetup()) return { ended, sent: 0, failed: 0 };
    const now = new Date();
    const dates = await clubMeetingDates(service, now, new Date(now.getTime() + AHEAD_MS));
    return { ended, ...(await sendClubReminders(service, clubMailerOf, dates)) };
  });
}
