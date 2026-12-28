import { expect, it } from 'vitest';
import type { DocNode } from './doc';
import { docHtml } from './docHtml';

const html = (...content: DocNode[]) => docHtml({ type: 'doc', content });
const text = (words: string, ...marks: DocNode['marks'] & object): DocNode => ({ type: 'text', text: words, marks });

it('draws the nodes and marks the reader draws', () => {
  expect(
    html(
      { type: 'heading', attrs: { level: 3 }, content: [text('Hi')] },
      { type: 'paragraph', content: [text('a', { type: 'bold' }, { type: 'italic' }), { type: 'hardBreak' }, text('b', { type: 'link', attrs: { href: 'https://x.test/?a=1&b=2' } })] },
      { type: 'bulletList', content: [{ type: 'listItem', content: [{ type: 'paragraph', content: [text('one')] }] }] },
    ),
  ).toBe('<h3>Hi</h3><p><em><strong>a</strong></em><br><a href="https://x.test/?a=1&amp;b=2">b</a></p><ul><li><p>one</p></li></ul>');
});

it('no code gets in: words escaped, other links and unknown nodes dropped', () => {
  expect(html({ type: 'paragraph', content: [text('<script>'), text('x', { type: 'link', attrs: { href: 'javascript:alert(1)' } })] }, { type: 'iframe' })).toBe(
    '<p>&lt;script&gt;x</p>',
  );
});
