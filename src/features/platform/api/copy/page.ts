// One page of the client's copy: opens in any browser, no app needed.
import { escapeHtml } from '@/lib/text/html';

const STYLE =
  'body{max-width:44rem;margin:2rem auto;padding:0 1rem;font:1.05rem/1.6 Georgia,serif;color:#2f2a26}img{max-width:100%}article{border-top:1px solid #ddd;padding:1rem 0}.reply{margin-left:2rem}.quiet{color:#6f665e;font-size:.9rem}';

export const htmlPage = (title: string, body: string): string =>
  `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(title)}</title><style>${STYLE}</style></head><body><h1>${escapeHtml(title)}</h1>${body}</body></html>`;

/** Null and blank text draw nothing. */
export const tag = (name: string, text: string | null | undefined): string => (text ? `<${name}>${escapeHtml(text)}</${name}>` : '');
export const quiet = (text: string): string => `<p class="quiet">${escapeHtml(text)}</p>`;
export const linkHtml = (href: string, label: string): string => `<a href="${escapeHtml(href)}">${escapeHtml(label)}</a>`;
