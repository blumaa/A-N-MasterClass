// The one email layout: plain text in, HTML + text out. Styles are inline: mail programs drop stylesheets.
export type EmailLink = { href: string; label: string };
export type EmailContent = {
  heading: string;
  /** Plain text. Blank line = paragraph. */
  body: string;
  button?: EmailLink;
  footer: { note: string; link?: EmailLink };
};

const INK = '#2f2a26';
const QUIET = '#6f665e';
const ACCENT = '#7a4b32';
const FONT = "Georgia, 'Times New Roman', serif";

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escape = (s: string) => s.replace(/[&<>"']/g, (c) => ENTITIES[c]!);

// Split on addresses first, escape each piece after: escaping first would cut addresses at `&`.
const ADDRESS = /(https?:\/\/[^\s<>"']*[^\s<>"'.,;:!?)\]])/g;
const inline = (text: string) =>
  text
    .split(ADDRESS)
    .map((piece, i) => (i % 2 === 1 ? `<a href="${escape(piece)}" style="color:${ACCENT}">${escape(piece)}</a>` : escape(piece)))
    .join('')
    .replace(/\n/g, '<br>');

const paragraphs = (body: string) => body.split(/\n{2,}/).filter((p) => p.trim() !== '');

function html({ heading, body, button, footer }: EmailContent): string {
  const text = paragraphs(body)
    .map((p) => `<p class="body" style="margin:0 0 16px;font-size:17px;line-height:1.6;color:${INK}">${inline(p)}</p>`)
    .join('');
  const action = button
    ? `<p style="margin:24px 0 8px"><a href="${escape(button.href)}" style="display:inline-block;padding:12px 24px;border-radius:999px;background:${ACCENT};color:#ffffff;text-decoration:none;font-size:16px">${escape(button.label)}</a></p>`
    : '';
  const link = footer.link ? `<br><a href="${escape(footer.link.href)}" style="color:${QUIET}">${escape(footer.link.label)}</a>` : '';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escape(heading)}</title></head><body style="margin:0;padding:24px 12px;background:#f5f0ea;font-family:${FONT}"><div style="max-width:600px;margin:0 auto"><div style="padding:32px 28px;border-radius:12px;background:#ffffff"><h1 style="margin:0 0 20px;font-size:26px;line-height:1.25;font-weight:normal;color:${INK}">${escape(heading)}</h1>${text}${action}</div><p style="margin:20px 28px;font-size:13px;line-height:1.6;color:${QUIET}">${escape(footer.note)}${link}</p></div></body></html>`;
}

function plain({ heading, body, button, footer }: EmailContent): string {
  const parts = [heading, ...paragraphs(body), ...(button ? [`${button.label}: ${button.href}`] : [])];
  const end = ['---', footer.note, ...(footer.link ? [`${footer.link.label}: ${footer.link.href}`] : [])];
  return `${parts.join('\n\n')}\n\n${end.join('\n')}\n`;
}

export function renderEmail(content: EmailContent): { html: string; text: string } {
  const clean = { ...content, body: content.body.replace(/\r\n?/g, '\n').trim() };
  return { html: html(clean), text: plain(clean) };
}
