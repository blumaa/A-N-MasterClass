// Text into HTML strings (email, the client's copy). React pages escape by themselves.
const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapeHtml = (s: string): string => s.replace(/[&<>"']/g, (c) => ENTITIES[c]!);
/** Plain text: line breaks kept. */
export const textHtml = (s: string): string => escapeHtml(s).replace(/\r?\n/g, '<br>');
