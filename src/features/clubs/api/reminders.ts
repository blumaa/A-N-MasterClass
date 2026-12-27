// Meeting reminders: one email per member and date, only to members who keep "Meeting reminders" on.
// Marked as sent before sending: a repeated call never sends twice.
import { JOIN_OPENS_MINUTES } from '@/lib/calendar/joinWindow';
import type { Repo } from '@/lib/data/repo';
import type { ClubReminder, Space } from '@/lib/data/types';
import { sendAll, type SendCounts } from '@/lib/email/mail';
import { formatInZone } from '@/lib/format/date';
import { clubMeetingHref } from '../paths';
import { clubMail, type ClubMailerOf } from './clubMail';

export type ReminderDate = ClubReminder & { key: string; title: string; startsAt: Date; timeZone: string };

async function remind(service: Repo, mailerOf: ClubMailerOf, spaces: readonly Space[], date: ReminderDate): Promise<SendCounts> {
  const club = await service.product(date.clubId);
  const space = spaces.find((s) => s.id === club?.spaceId);
  if (club?.status !== 'published' || !space) return { sent: 0, failed: 0 };
  const mailer = await mailerOf(space.organizationId);
  if (!mailer) return { sent: 0, failed: 0 };
  const ids = (await service.clubMembers(club.id)).filter((m) => m.emailReminders).map((m) => m.profileId);
  const { clubId, meetupId, occurrence } = date;
  const people = await service.profilesByIds(await service.claimClubReminders({ clubId, meetupId, occurrence }, ids));
  const content = {
    subject: `${club.title}: ${date.title}`,
    body: `${formatInZone(date.startsAt, date.timeZone)}\n\nThe video link opens ${JOIN_OPENS_MINUTES} minutes before the start.`,
    button: { path: clubMeetingHref(club.slug, date.key), label: 'Open meeting' },
  };
  return sendAll(
    people.map((person) => clubMail(mailer, { space, club }, person, content, 'reminders')),
    mailer.send,
  );
}

export async function sendClubReminders(service: Repo, mailerOf: ClubMailerOf, dates: readonly ReminderDate[]): Promise<SendCounts> {
  const total = { sent: 0, failed: 0 };
  if (dates.length === 0) return total;
  const spaces = await service.spaces();
  // One date after the other: a run that breaks off loses at most the date it was on.
  for (const date of dates) {
    const { sent, failed } = await remind(service, mailerOf, spaces, date);
    total.sent += sent;
    total.failed += failed;
  }
  return total;
}
