import React from 'react';

import ReferenceChip from 'design-system/ReferenceChip';

import { useIntl } from 'utils/cl-intl';

import { inlineParts } from './answerBlocks';
import CitationPreview from './CitationPreview';
import { parseAnswer } from './citations';
import messages from './messages';

export interface Citations {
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

interface Props {
  text: string;
  citations: Citations;
}

// A line of an answer: its text, strong where the answer stresses it, and
// each cited input as a numbered chip that opens the input.
const AnswerInline = ({ text, citations }: Props) => {
  const { formatMessage } = useIntl();
  const {
    citedIds,
    quotes,
    deletedIds,
    deletedReason,
    noun,
    openInputId,
    onOpenCitation,
  } = citations;

  return (
    <>
      {parseAnswer(text).map((part, partIndex) =>
        part.kind === 'text'
          ? inlineParts(part.text).map(({ text: words, isStrong }, index) =>
              isStrong ? (
                <strong key={`${partIndex}-${index}`}>{words}</strong>
              ) : (
                <React.Fragment key={`${partIndex}-${index}`}>
                  {words}
                </React.Fragment>
              )
            )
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
                    preview={
                      <CitationPreview
                        inputId={inputId}
                        number={number}
                        quote={quotes[inputId]}
                      />
                    }
                    openLabel={formatMessage(messages.openCitedInput)}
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
    </>
  );
};

export default AnswerInline;
