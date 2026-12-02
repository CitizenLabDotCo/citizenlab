import React from 'react';

import Tooltip from 'design-system/Tooltip';
import UnstyledButton from 'design-system/UnstyledButton';

import { useIntl } from 'utils/cl-intl';

import styles from './AskAi.module.css';
import CitationPreview from './CitationPreview';
import { AnswerPart } from './citations';
import messages from './messages';

interface Props {
  parts: AnswerPart[];
  // The cited inputs in the order they are first cited: a citation's number.
  citedIds: string[];
  onOpenCitation: (inputId: string) => void;
}

// An answer with each cited input as a numbered chip that opens the input.
const AnswerText = ({ parts, citedIds, onOpenCitation }: Props) => {
  const { formatMessage } = useIntl();

  return (
    <p className={styles.answer}>
      {parts.map((part, partIndex) =>
        part.kind === 'text'
          ? part.text
          : part.ids.map((inputId) => {
              const number = citedIds.indexOf(inputId) + 1;
              return (
                <Tooltip
                  key={`${partIndex}-${inputId}`}
                  content={
                    <CitationPreview inputId={inputId} number={number} />
                  }
                >
                  <UnstyledButton
                    className={styles.citation}
                    aria-label={formatMessage(messages.openCitation, {
                      number,
                    })}
                    onPress={() => onOpenCitation(inputId)}
                  >
                    {number}
                  </UnstyledButton>
                </Tooltip>
              );
            })
      )}
    </p>
  );
};

export default AnswerText;
