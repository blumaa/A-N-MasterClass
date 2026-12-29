// Composition root: picks the FileStore for DATA_SOURCE. Server only.
import 'server-only';
import { dataSource, devAuthAllowed } from '@/config/dataSource';
import { adminClient } from '@/lib/supabase/admin';
import { createSupabaseFileStore } from '@/lib/supabase/fileStore';
import { createDevFileStore } from './devFiles';
import { createFakeFileStore, type Bucket, type FileStore } from './fileStore';

export function getFileStore(bucket: Bucket = 'resources'): FileStore {
  switch (dataSource()) {
    case 'fake':
      // Dev server: files really upload and play. Else (Storybook build, e2e): recognisable URLs only.
      return devAuthAllowed(process.env) ? createDevFileStore(bucket) : createFakeFileStore(undefined, bucket);
    case 'supabase':
      return createSupabaseFileStore(adminClient(), bucket);
  }
}
