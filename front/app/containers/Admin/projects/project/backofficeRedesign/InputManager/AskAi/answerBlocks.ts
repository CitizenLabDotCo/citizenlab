// The Markdown structure an answer keeps: paragraphs and lists. Anything
// else stays text, as the model wrote it.
export type AnswerBlock =
  | { kind: 'paragraph'; text: string }
  | { kind: 'heading'; text: string }
  | { kind: 'list'; ordered: false; items: string[] }
  | { kind: 'list'; ordered: true; start: number; items: string[] };

const BULLET = /^\s*[-*•]\s+(.*)$/;
const NUMBERED = /^\s*(\d+)[.)]\s+(.*)$/;
const HEADING = /^\s*#{1,6}\s+(.*)$/;
// A line under a list item, indented: more of that item.
const INDENTED = /^\s+\S/;

/** Splits an answer into paragraphs, headings and lists. */
export const answerBlocks = (answer: string): AnswerBlock[] => {
  const blocks: AnswerBlock[] = [];
  // The lines of the paragraph being read.
  let lines: string[] = [];

  const endParagraph = () => {
    if (lines.length > 0) {
      blocks.push({ kind: 'paragraph', text: lines.join('\n') });
    }
    lines = [];
  };

  for (const line of answer.split('\n')) {
    const last = blocks.at(-1);
    const bullet = BULLET.exec(line);
    const numbered = NUMBERED.exec(line);
    const heading = HEADING.exec(line);

    if (bullet || numbered) {
      endParagraph();
      const item = bullet ? bullet[1] : numbered?.[2] ?? '';
      const ordered = !bullet;
      // Blank lines between items keep one list; text between them ends it,
      // as the paragraph it makes is now the last block.
      const previous = blocks.at(-1);
      if (previous?.kind === 'list' && previous.ordered === ordered) {
        previous.items.push(item);
      } else if (numbered) {
        blocks.push({
          kind: 'list',
          ordered: true,
          start: Number(numbered[1]),
          items: [item],
        });
      } else {
        blocks.push({ kind: 'list', ordered: false, items: [item] });
      }
    } else if (heading) {
      endParagraph();
      blocks.push({ kind: 'heading', text: heading[1] });
    } else if (line.trim() === '') {
      endParagraph();
    } else if (
      last?.kind === 'list' &&
      lines.length === 0 &&
      INDENTED.test(line)
    ) {
      last.items[last.items.length - 1] += ` ${line.trim()}`;
    } else {
      lines.push(line);
    }
  }

  endParagraph();
  return blocks;
};

// `**strong**` inside a line.
const STRONG = /\*\*(.+?)\*\*/g;

export type InlinePart = { text: string; isStrong: boolean };

/** Splits text into plain and strong parts. */
export const inlineParts = (text: string): InlinePart[] => {
  const parts: InlinePart[] = [];
  let start = 0;

  for (const match of text.matchAll(STRONG)) {
    if (match.index > start) {
      parts.push({ text: text.slice(start, match.index), isStrong: false });
    }
    parts.push({ text: match[1], isStrong: true });
    start = match.index + match[0].length;
  }

  if (start < text.length) {
    parts.push({ text: text.slice(start), isStrong: false });
  }
  return parts;
};
