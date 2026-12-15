// Notification link -> URL. Lives in app/: post links are community paths, step links programs paths, reports the moderation page (G30).
import type { NotificationLink } from '@/features/community/api/notifications';
import { moderationHref, postHref } from '@/features/community/paths';
import { stepHref } from '@/features/programs/paths';

export function notificationHref(link: NotificationLink | null): string | null {
  if (!link) return null;
  switch (link.kind) {
    case 'post':
      return postHref(link.community, link.postId);
    case 'step':
      return stepHref(link.program, link.stepId);
    case 'reports':
      return moderationHref;
  }
}
