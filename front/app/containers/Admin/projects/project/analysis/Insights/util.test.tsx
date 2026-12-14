import { escapeHtml, markdownToHtml } from './util';

describe('markdownToHtml', () => {
  it('converts bold and italic', () => {
    expect(
      markdownToHtml('A **bold** and *italic* and __b__ and _i_ text')
    ).toBe(
      '<p>A <strong>bold</strong> and <em>italic</em> and <strong>b</strong> and <em>i</em> text</p>'
    );
  });

  it('keeps snake_case words and lone asterisks as they are', () => {
    expect(markdownToHtml('use some_snake_case here, 2 * 3')).toBe(
      '<p>use some_snake_case here, 2 * 3</p>'
    );
  });

  it('puts each line in its own paragraph', () => {
    expect(markdownToHtml('one\r\ntwo\n\nthree')).toBe(
      '<p>one</p><p>two</p><p>three</p>'
    );
  });

  it('converts unordered and ordered lists', () => {
    expect(markdownToHtml('- a\n* b **x**\n\n1. c\n2. d')).toBe(
      '<ul><li>a</li><li>b <strong>x</strong></li></ul><ol><li>c</li><li>d</li></ol>'
    );
  });

  it('keeps an ordered list together across blank lines', () => {
    expect(markdownToHtml('1. a\n\n2. b\n\n3. c')).toBe(
      '<ol><li>a</li><li>b</li><li>c</li></ol>'
    );
  });

  it('keeps an unordered list together across blank lines', () => {
    expect(markdownToHtml('- a\n\n- b')).toBe('<ul><li>a</li><li>b</li></ul>');
  });

  it('closes a list before a paragraph', () => {
    expect(markdownToHtml('- a\ntext')).toBe('<ul><li>a</li></ul><p>text</p>');
  });

  it('converts headings to h3, the level the text editor supports', () => {
    expect(markdownToHtml('## Title\nbody')).toBe('<h3>Title</h3><p>body</p>');
    expect(markdownToHtml('# T')).toBe('<h3>T</h3>');
    expect(markdownToHtml('#### T')).toBe('<h3>T</h3>');
  });

  it('closes a list before a paragraph after blank lines', () => {
    expect(markdownToHtml('- a\n\ntext')).toBe('<ul><li>a</li></ul><p>text</p>');
  });

  it('removes references', () => {
    expect(
      markdownToHtml('Claim [3a1f5c2e-8b1d-4c6e-9f3a-1b2c3d4e5f60], more')
    ).toBe('<p>Claim more</p>');
  });

  it('escapes HTML', () => {
    expect(markdownToHtml('<script>alert("x")</script> **ok**')).toBe(
      '<p>&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; <strong>ok</strong></p>'
    );
  });

  it('returns an empty string for empty input', () => {
    expect(markdownToHtml('')).toBe('');
  });
});

describe('escapeHtml', () => {
  it('escapes special characters', () => {
    expect(escapeHtml(`<a href="x">&'</a>`)).toBe(
      '&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;'
    );
  });
});
