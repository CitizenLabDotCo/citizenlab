import React from 'react';

import ReferenceChip from 'design-system/ReferenceChip';

import { useIntl } from 'utils/cl-intl';

import styles from './AskAi.module.css';
import CitationPreview from './CitationPreview';
import { AnswerPart } from './citations';
import messages from './messages';

interface Props {
  parts: AnswerPart[];
  // The cited inputs in the order they are first cited: a citation's number.
  citedIds: string[];
  // Per cited input, the words the answer quotes from it.
  quotes: Record<string, string>;
  // Cited inputs deleted since: their chips stay, greyed, and do not open.
  deletedIds: string[];
  deletedReason: string;
  // The input term, in lower case.
  noun: string;
  // The cited input open beside the chat.
  openInputId: string | undefined;
  onOpenCitation: (inputId: string) => void;
}

// An answer with each cited input as a numbered chip that opens the input.
const AnswerText = ({
  parts,
  citedIds,
  quotes,
  deletedIds,
  deletedReason,
  noun,
  openInputId,
  onOpenCitation,
}: Props) => {
  const { formatMessage } = useIntl();

  return (
    <p className={styles.answer}>
      {parts.map((part, partIndex) =>
        part.kind === 'text'
          ? part.text
          : part.ids.map((inputId, idIndex) => {
              const number = citedIds.indexOf(inputId) + 1;
              return (
                <React.Fragment key={`${partIndex}-${inputId}`}>
                  {/* Chips side by side read as "1 2", a space apart. */}
                  {idIndex > 0 && ' '}
                  <ReferenceChip
                    aria-label={formatMessage(messages.openCitation2, {
                      noun,
                      number,
                    })}
                    tooltip={
                      <CitationPreview
                        inputId={inputId}
                        number={number}
                        quote={quotes[inputId]}
                        noun={noun}
                      />
                    }
                    isCurrent={inputId === openInputId}
                    deletedReason={
                      deletedIds.includes(inputId) ? deletedReason : undefined
                    }
                    onPress={() => onOpenCitation(inputId)}
                  >
                    {number}
                  </ReferenceChip>
                </React.Fragment>
              );
            })
      )}
    </p>
  );
};

export default AnswerText;
