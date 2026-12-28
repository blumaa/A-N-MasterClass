// A document as an HTML string, for files outside the app. Same nodes and marks as DocBody.
import { escapeHtml } from '@/lib/text/html';
import { headingLevel, markHref, type Doc, type DocNode } from './doc';

const TAGS: Record<string, string> = { paragraph: 'p', blockquote: 'blockquote', bulletList: 'ul', orderedList: 'ol' };

function textOf(node: DocNode): string {
  return (node.marks ?? []).reduce((out, mark) => {
    if (mark.type === 'bold') return `<strong>${out}</strong>`;
    if (mark.type === 'italic') return `<em>${out}</em>`;
    const href = mark.type === 'link' ? markHref(mark) : null;
    return href === null ? out : `<a href="${escapeHtml(href)}">${out}</a>`;
  }, escapeHtml(node.text ?? ''));
}

function nodeHtml(node: DocNode): string {
  if (node.type === 'text') return textOf(node);
  if (node.type === 'hardBreak') return '<br>';
  const inside = (node.content ?? []).map(nodeHtml).join('');
  const tag = node.type === 'heading' ? `h${headingLevel(node)}` : node.type === 'listItem' ? 'li' : TAGS[node.type];
  return tag ? `<${tag}>${inside}</${tag}>` : '';
}

export const docHtml = (doc: Doc): string => (doc.content ?? []).map(nodeHtml).join('');
