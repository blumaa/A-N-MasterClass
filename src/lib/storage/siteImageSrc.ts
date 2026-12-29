// Composition root: public URL of a site image for DATA_SOURCE. Server only.
import 'server-only';
import { dataSource } from '@/config/dataSource';
import { supabasePublic } from '@/config/supabase';
import { samplePhotoSrc } from '@/lib/data/fake/samplePhotoSrc';
import { FAKE_FILES_ORIGIN } from './fileStore';
import { siteImageUrl } from './siteImages';

export function siteImageSrc(path: string): string {
  if (dataSource() === 'supabase') return siteImageUrl(path, supabasePublic().url);
  return samplePhotoSrc(path) ?? siteImageUrl(path, FAKE_FILES_ORIGIN);
}
