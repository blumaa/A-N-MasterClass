'use client';
// Inputs of one page section, driven by SECTION_SPECS (G11). Fields post as `f.<name>`,
// item rows as `i.<row>.<name>`; the server drops blank rows.
import { ImageUpload } from '@/components/ImageUpload/ImageUpload';
import { RowList } from '@/components/RowList/RowList';
import { Field, Input, Select, Textarea } from '@/components/ui/mds';
import type { ImageUrls } from '@/lib/site/sectionImages';
import { SECTION_SPECS, isRefType, type FieldSpec, type RefType, type SectionChoices, type SiteSection } from '@/lib/site/sections';

const HINTS: Partial<Record<FieldSpec['type'], string>> = {
  href: 'A site path like /programs, or a full https:// link.',
  vimeo: 'Paste the Vimeo link or the video id.',
};

const PLACEHOLDERS: Record<RefType, string> = { program: 'Choose a program', offer: 'Choose an offer' };

type FieldProps = { spec: FieldSpec; name: string; value: string; choices: SectionChoices; images: ImageUrls };

function Control({ spec, name, value, choices }: FieldProps) {
  if (spec.type === 'choice') {
    return (
      <Select name={name} defaultValue={value || spec.options?.[0]?.value}>
        {spec.options?.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </Select>
    );
  }
  if (isRefType(spec.type)) {
    return (
      <Select name={name} defaultValue={value}>
        <option value="">{PLACEHOLDERS[spec.type]}</option>
        {choices[spec.type].map((c) => (
          <option key={c.slug} value={c.slug}>
            {c.title}
          </option>
        ))}
      </Select>
    );
  }
  return spec.type === 'textarea' ? <Textarea name={name} defaultValue={value} rows={4} /> : <Input name={name} defaultValue={value} />;
}

function SpecField(props: FieldProps) {
  const { spec, name, value, images } = props;
  if (spec.type === 'image') {
    const src = value ? images[value] : undefined;
    return <ImageUpload name={name} label={spec.label} current={value && src ? { path: value, src } : undefined} />;
  }
  return (
    <Field label={spec.label} hint={HINTS[spec.type]} required={spec.required}>
      <Control {...props} />
    </Field>
  );
}

type Props = { section: SiteSection; choices: SectionChoices; images: ImageUrls };

export function SectionFields({ section, choices, images }: Props) {
  const { fields, item } = SECTION_SPECS[section.kind];
  return (
    <>
      {fields.map((f) => (
        <SpecField key={f.name} spec={f} name={`f.${f.name}`} value={section.fields[f.name] ?? ''} choices={choices} images={images} />
      ))}
      {item ? (
        <RowList title={`${item.label}s`} itemLabel={item.label} items={section.items}>
          {(saved, row) =>
            item.fields.map((f) => (
              <SpecField key={f.name} spec={{ ...f, required: false }} name={`i.${row}.${f.name}`} value={saved?.[f.name] ?? ''} choices={choices} images={images} />
            ))
          }
        </RowList>
      ) : null}
    </>
  );
}
