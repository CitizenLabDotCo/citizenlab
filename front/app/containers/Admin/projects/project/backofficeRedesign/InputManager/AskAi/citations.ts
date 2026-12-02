export type AnswerPart =
  | { kind: 'text'; text: string }
  | { kind: 'citation'; ids: string[] };

// Answers cite inputs by id. The brackets are optional, as in the answers of
// the AI analysis screens.
const CITATION =
  /\[?([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\]?/g;

// What separates citations that belong together: `[a] [b]` or `[a, b]`.
const BETWEEN_CITATIONS = /^[\s,]*$/;

/** Splits an answer into text and citations, joining citations that follow each other. */
export const parseAnswer = (answer: string): AnswerPart[] => {
  const parts: AnswerPart[] = [];
  let textStart = 0;

  for (const match of answer.matchAll(CITATION)) {
    const text = answer.slice(textStart, match.index);
    const previous = parts.at(-1);

    if (previous?.kind === 'citation' && BETWEEN_CITATIONS.test(text)) {
      if (!previous.ids.includes(match[1])) previous.ids.push(match[1]);
    } else {
      if (text) parts.push({ kind: 'text', text });
      parts.push({ kind: 'citation', ids: [match[1]] });
    }

    textStart = match.index + match[0].length;
  }

  const rest = answer.slice(textStart);
  if (rest) parts.push({ kind: 'text', text: rest });
  return parts;
};

/** The cited input ids, each once, in the order they are first cited. */
export const citedIds = (answer: string) => [
  ...new Set([...answer.matchAll(CITATION)].map((match) => match[1])),
];

/** The answer without its citations, to copy elsewhere. */
export const plainAnswer = (answer: string) =>
  parseAnswer(answer)
    .map((part) => (part.kind === 'text' ? part.text : ''))
    .join('')
    .replace(/[ \t]+([.,;:!?])/g, '$1')
    .trim();
