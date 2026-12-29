// Display names for shared enums. UI shows these, never the raw stored value.
import type { Role } from '@/lib/auth/capabilities';
import type { ProductKind, ResourceKind } from '@/lib/data/types';
import type { PublishStatus } from '@/lib/programs/access';

export const PUBLISH_STATUS_LABELS: Record<PublishStatus, string> = {
  draft: 'Draft',
  published: 'Published',
};

export const ROLE_LABELS: Record<Role, string> = {
  owner: 'Admin',
  shared: 'Admin',
  assistant: 'Assistant',
  support: 'Support',
};

export const PRODUCT_KIND_LABELS: Record<ProductKind, string> = {
  program: 'Program',
  community: 'Community',
  coaching: 'Coaching',
  club: 'Club',
};

export const RESOURCE_KIND_LABELS: Record<ResourceKind, string> = {
  text: 'Text',
  video: 'Video',
  picture: 'Picture',
  document: 'Document',
  audio: 'Audio',
  link: 'Link',
};
