// First words of a section, so its row in the editor is recognisable. null = nothing filled in.
import { SECTION_SPECS, isRefType, type SectionChoices, type SiteSection } from '@/lib/site/sections';

const MAX = 90;
const READABLE = ['heading', 'eyebrow', 'body'];

const clip = (text: string) => (text.length > MAX ? `${text.slice(0, MAX).trimEnd()}…` : text);

export function sectionSummary(section: SiteSection, choices: SectionChoices): string | null {
  const { fields, item } = SECTION_SPECS[section.kind];
  const ref = fields.find((f) => isRefType(f.type) && section.fields[f.name]);
  const picked = ref && isRefType(ref.type) ? choices[ref.type].find((c) => c.slug === section.fields[ref.name])?.title : undefined;
  const text = READABLE.map((name) => section.fields[name]).find(Boolean)?.replaceAll(/\s+/g, ' ');
  const count = section.items.length;
  const rows = item && count > 0 ? `${count} ${item.label.toLowerCase()}${count === 1 ? '' : 's'}` : undefined;
  const video = section.fields.vimeoId ? 'Vimeo video' : undefined;
  const parts = [text ? clip(text) : undefined, picked, rows, video].filter(Boolean);
  if (parts.length > 0) return parts.join(' · ');
  return section.fields.image ? 'Picture' : null;
}
