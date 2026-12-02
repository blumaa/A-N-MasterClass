// Studio > Branding: site title, header choice, logo and browser icon. The page injects imageSrc
// (siteImageSrc) so this stays free of server config. Site title = space name (settings.manage).
import { ActionForm, type FormAction } from '@/components/ActionForm/ActionForm';
import { ImageUpload } from '@/components/ImageUpload/ImageUpload';
import { Field, Input, Select } from '@/components/ui/mds';
import type { HeaderDisplay } from '@/lib/data/types';
import { SITE_TITLE_MAX, type BrandMarks } from '../api/branding';

type Props = { action: FormAction; marks: BrandMarks; siteTitle: string; canEditTitle: boolean; imageSrc: (path: string) => string };

const HEADER_CHOICES: readonly [HeaderDisplay, string][] = [
  ['logo', 'Logo'],
  ['title', 'Site title'],
  ['both', 'Logo and site title'],
];

const current = (path: string | null, imageSrc: Props['imageSrc']) => (path ? { path, src: imageSrc(path) } : undefined);

export function BrandMarksForm({ action, marks, siteTitle, canEditTitle, imageSrc }: Props) {
  return (
    <ActionForm action={action} fields={{}} submit="Save header and icon">
      {canEditTitle ? (
        <Field label="Site title" hint="Shown in the header and browser tab.">
          <Input name="siteTitle" defaultValue={siteTitle} required maxLength={SITE_TITLE_MAX} />
        </Field>
      ) : null}
      <Field label="Header shows" hint="Without a logo the header shows the site title.">
        <Select name="headerDisplay" defaultValue={marks.headerDisplay}>
          {HEADER_CHOICES.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
      </Field>
      <ImageUpload name="logoPath" label="Logo" current={current(marks.logoPath, imageSrc)} />
      <ImageUpload name="faviconPath" label="Browser icon (square, at least 512 × 512)" current={current(marks.faviconPath, imageSrc)} />
    </ActionForm>
  );
}
