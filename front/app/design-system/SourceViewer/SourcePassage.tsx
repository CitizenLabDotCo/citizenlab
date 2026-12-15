import React from 'react';

import styles from './SourceViewer.module.css';

type Props = {
  text: string;
  // The words the answer quotes, marked where they first appear. Unmarked
  // when they are not in the text.
  passage?: string;
};

const normalise = (text: string) => text.replace(/\s+/g, ' ').toLowerCase();

// Where `passage` starts and ends in `text`, ignoring case and runs of spaces.
export const findPassage = (text: string, passage: string) => {
  const target = normalise(passage).trim();
  if (!target) return undefined;

  // Map each character of the normalised text back to the original.
  const offsets: number[] = [];
  let normalised = '';
  for (let index = 0; index < text.length; index++) {
    const isSpace = /\s/.test(text[index]);
    if (isSpace && normalised.endsWith(' ')) continue;
    offsets.push(index);
    normalised += isSpace ? ' ' : text[index].toLowerCase();
  }

  const start = normalised.indexOf(target);
  if (start < 0) return undefined;
  const last = offsets[start + target.length - 1];
  return { start: offsets[start], end: last + 1 };
};

// The text of a source, with the passage an answer quotes marked.
const SourcePassage = ({ text, passage }: Props) => {
  const found = passage ? findPassage(text, passage) : undefined;

  return (
    <p className={styles.text}>
      {found ? (
        <>
          {text.slice(0, found.start)}
          <mark className={styles.mark}>
            {text.slice(found.start, found.end)}
          </mark>
          {text.slice(found.end)}
        </>
      ) : (
        text
      )}
    </p>
  );
};

export default SourcePassage;
