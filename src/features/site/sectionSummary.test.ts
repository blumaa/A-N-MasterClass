import { expect, it } from 'vitest';
import { newSection } from '@/lib/site/sections';
import { sectionSummary } from './sectionSummary';

const choices = { program: [{ slug: 'a', title: 'Basics' }], offer: [] };

it('names a section by its first words, rows or picked record; null when empty', () => {
  const text = newSection('text', '1');
  expect(sectionSummary(text, choices)).toBeNull();
  expect(sectionSummary({ ...text, fields: { heading: '', body: 'Line one\nline two' } }, choices)).toBe('Line one line two');
  expect(sectionSummary({ ...text, fields: { body: 'x'.repeat(200) } }, choices)).toHaveLength(91);
  const faq = newSection('faq', '2');
  expect(sectionSummary({ ...faq, fields: { heading: 'FAQ' }, items: [{ question: 'q', answer: 'a' }] }, choices)).toBe('FAQ · 1 question');
  const curriculum = newSection('curriculum', '3');
  expect(sectionSummary({ ...curriculum, fields: { programSlug: 'a' } }, choices)).toBe('Basics');
  expect(sectionSummary({ ...newSection('hero', '4'), fields: { image: 'x.jpg' } }, choices)).toBe('Picture');
});
