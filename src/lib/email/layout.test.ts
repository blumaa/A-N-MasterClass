import { describe, expect, it } from 'vitest';
import { renderEmail } from './layout';

const footer = { note: 'You joined Book club.', link: { href: 'https://x.test/off?token=a&b=1', label: 'Stop these emails' } };

describe('renderEmail', () => {
  it('escapes what people typed', () => {
    const { html, text } = renderEmail({ heading: '<Tea>', body: 'a <script>x</script> & "b"', footer });
    expect(html).not.toContain('<script>');
    expect(html).toContain('a &lt;script&gt;x&lt;/script&gt; &amp; &quot;b&quot;');
    expect(html).toContain('&lt;Tea&gt;');
    expect(text).toContain('a <script>x</script> & "b"');
  });

  it('blank line = new paragraph, line end = line break', () => {
    const { html } = renderEmail({ heading: 'H', body: 'one\r\ntwo\n\n\nthree', footer });
    expect(html).toContain('one<br>two</p>');
    expect(html.match(/<p class="body"/g)).toHaveLength(2);
  });

  it('web addresses become links, without the full stop after them', () => {
    const { html } = renderEmail({ heading: 'H', body: 'See https://a.test/x?a=1&b=2. Not javascript:alert(1)', footer });
    expect(html).toContain('<a href="https://a.test/x?a=1&amp;b=2" style="color:#7a4b32">https://a.test/x?a=1&amp;b=2</a>. Not');
    expect(html).not.toContain('href="javascript');
  });

  it('button and footer link in both versions', () => {
    const { html, text } = renderEmail({ heading: 'H', body: 'B', button: { href: 'https://x.test/m', label: 'Open meeting' }, footer });
    expect(html).toContain('href="https://x.test/m"');
    expect(html).toContain('href="https://x.test/off?token=a&amp;b=1"');
    expect(text).toBe('H\n\nB\n\nOpen meeting: https://x.test/m\n\n---\nYou joined Book club.\nStop these emails: https://x.test/off?token=a&b=1\n');
  });

  it('no footer link: note only', () => {
    expect(renderEmail({ heading: 'H', body: 'B', footer: { note: 'Test.' } }).text).toBe('H\n\nB\n\n---\nTest.\n');
  });
});
