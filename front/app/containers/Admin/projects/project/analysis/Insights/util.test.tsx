import { escapeHtml, markdownToHtml } from './util';

describe('markdownToHtml', () => {
  it('converts bold and italic', () => {
    expect(
      markdownToHtml('A **bold** and *italic* and __b__ and _i_ text')
    ).toBe(
      '<p>A <strong>bold</strong> and <em>italic</em> and <strong>b</strong> and <em>i</em> text</p>'
    );
  });

  it('converts one-character spans separately when several share a line', () => {
    expect(markdownToHtml('**A** and **B**')).toBe(
      '<p><strong>A</strong> and <strong>B</strong></p>'
    );
    expect(markdownToHtml('*a* or *b*')).toBe('<p><em>a</em> or <em>b</em></p>');
    expect(markdownToHtml('__x__ and __y__')).toBe(
      '<p><strong>x</strong> and <strong>y</strong></p>'
    );
    expect(markdownToHtml('_x_ or _y_')).toBe('<p><em>x</em> or <em>y</em></p>');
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

  it('nests indented items and keeps the outer numbering', () => {
    expect(
      markdownToHtml('1. **Parks**\n   - more ponds\n2. **Lighting**\n   - streets')
    ).toBe(
      '<ol><li><strong>Parks</strong><ul><li>more ponds</li></ul></li><li><strong>Lighting</strong><ul><li>streets</li></ul></li></ol>'
    );
  });

  it('keeps indented continuation lines inside the list item', () => {
    expect(
      markdownToHtml('1. **Parks**\n   Residents want ponds\n2. **Lighting**')
    ).toBe(
      '<ol><li><strong>Parks</strong> Residents want ponds</li><li><strong>Lighting</strong></li></ol>'
    );
    expect(markdownToHtml('1. a\n   detail\n2. b')).toBe(
      '<ol><li>a detail</li><li>b</li></ol>'
    );
    expect(markdownToHtml('1. a\n2. b\ntext')).toBe(
      '<ol><li>a</li><li>b</li></ol><p>text</p>'
    );
  });

  it('closes several nested levels at once', () => {
    expect(markdownToHtml('- a\n  - b\n    - c\n- d\ntext')).toBe(
      '<ul><li>a<ul><li>b<ul><li>c</li></ul></li></ul></li><li>d</li></ul><p>text</p>'
    );
  });

  it('starts a new list when the type changes at the same level', () => {
    expect(markdownToHtml('- a\n  1. b\n  - c')).toBe(
      '<ul><li>a<ol><li>b</li></ol><ul><li>c</li></ul></li></ul>'
    );
  });

  it('keeps a sentence that starts with a year as a paragraph', () => {
    expect(markdownToHtml('2023. Residents asked for more parks')).toBe(
      '<p>2023. Residents asked for more parks</p>'
    );
    expect(markdownToHtml('10. ten')).toBe('<ol><li>ten</li></ol>');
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
