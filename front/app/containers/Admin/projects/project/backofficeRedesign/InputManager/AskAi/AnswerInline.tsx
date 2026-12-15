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

  const chip = (inputId: string) => {
    const number = citedIds.indexOf(inputId) + 1;
    return (
      <ReferenceChip
        aria-label={formatMessage(messages.openCitation2, { noun, number })}
        preview={
          <CitationPreview
            inputId={inputId}
            number={number}
            quote={quotes[inputId]}
          />
        }
        openLabel={formatMessage(messages.openCitedInput)}
        isCurrent={inputId === openInputId}
        deletedReason={deletedIds.includes(inputId) ? deletedReason : undefined}
        onPress={() => onOpenCitation(inputId)}
      >
        {number}
      </ReferenceChip>
    );
  };

  // Strong text first, so stressed words that hold a citation stay strong
  // around its chip.
  const withCitations = (words: string, key: string) =>
    parseAnswer(words).map((part, partIndex) =>
      part.kind === 'text' ? (
        <React.Fragment key={`${key}-${partIndex}`}>{part.text}</React.Fragment>
      ) : (
        part.ids.map((inputId, idIndex) => (
          <React.Fragment key={`${key}-${partIndex}-${inputId}`}>
            {/* Chips side by side read as "1 2", a space apart. */}
            {idIndex > 0 && ' '}
            {chip(inputId)}
          </React.Fragment>
        ))
      )
    );

  return (
    <>
      {inlineParts(text).map(({ text: words, isStrong }, index) =>
        isStrong ? (
          <strong key={index}>{withCitations(words, `${index}`)}</strong>
        ) : (
          <React.Fragment key={index}>
            {withCitations(words, `${index}`)}
          </React.Fragment>
        )
      )}
    </>
  );
};

export default AnswerInline;
