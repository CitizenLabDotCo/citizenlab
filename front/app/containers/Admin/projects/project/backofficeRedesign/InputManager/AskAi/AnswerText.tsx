import React from 'react';

import { answerBlocks } from './answerBlocks';
import AnswerInline, { Citations } from './AnswerInline';
import styles from './AskAi.module.css';

interface Props {
  answer: string;
  citations: Citations;
}

// An answer with its paragraphs and lists, and each cited input as a
// numbered chip that opens the input.
const AnswerText = ({ answer, citations }: Props) => (
  <div className={styles.answerText}>
    {answerBlocks(answer).map((block, index) => {
      switch (block.kind) {
        case 'paragraph':
          return (
            <p key={index} className={styles.answer}>
              <AnswerInline text={block.text} citations={citations} />
            </p>
          );
        case 'heading':
          return (
            <p key={index} className={styles.answerHeading}>
              <AnswerInline text={block.text} citations={citations} />
            </p>
          );
        case 'list': {
          const items = block.items.map((item, itemIndex) => (
            <li key={itemIndex}>
              <AnswerInline text={item} citations={citations} />
            </li>
          ));
          return block.ordered ? (
            <ol key={index} className={styles.answerList} start={block.start}>
              {items}
            </ol>
          ) : (
            <ul key={index} className={styles.answerList}>
              {items}
            </ul>
          );
        }
      }
    })}
  </div>
);

export default AnswerText;
