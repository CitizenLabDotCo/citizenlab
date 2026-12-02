import React from 'react';

import UnstyledButton from 'design-system/UnstyledButton';

import { useIntl } from 'utils/cl-intl';

import styles from './AskAi.module.css';
import { AnswerPart } from './citations';
import messages from './messages';

interface Props {
  parts: AnswerPart[];
  // The cited inputs in the order they are first cited: a citation's number.
  citedIds: string[];
  onOpenInput: (inputId: string) => void;
}

// An answer with each cited input as a numbered chip that opens the input.
const AnswerText = ({ parts, citedIds, onOpenInput }: Props) => {
  const { formatMessage } = useIntl();

  return (
    <p className={styles.answer}>
      {parts.map((part, partIndex) =>
        part.kind === 'text'
          ? part.text
          : part.ids.map((inputId) => {
              const number = citedIds.indexOf(inputId) + 1;
              return (
                <UnstyledButton
                  key={`${partIndex}-${inputId}`}
                  className={styles.citation}
                  aria-label={formatMessage(messages.openCitation, { number })}
                  onPress={() => onOpenInput(inputId)}
                >
                  {number}
                </UnstyledButton>
              );
            })
      )}
    </p>
  );
};

export default AnswerText;
