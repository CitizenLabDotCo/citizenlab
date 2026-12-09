import React from 'react';

import { useIntl } from 'utils/cl-intl';

import styles from './AskAi.module.css';
import messages from './messages';
import useCitedInputTitle from './useCitedInputTitle';

interface Props {
  inputId: string;
  number: number;
  // The words the answer quotes from the input.
  quote: string | undefined;
  noun: string;
}

// What a citation's tooltip says: the cited input and the passage the answer
// quotes, or else what a press does.
// The tooltip only renders while open, so the input loads on hover.
const CitationPreview = ({ inputId, number, quote, noun }: Props) => {
  const { formatMessage } = useIntl();
  const title = useCitedInputTitle(inputId, number);

  return (
    <span className={styles.citationPreview}>
      {title && <span className={styles.citationTitle}>{title}</span>}
      <span>
        {quote
          ? formatMessage(messages.quotedPassage, { quote })
          : formatMessage(messages.openThisInput2, { noun })}
      </span>
    </span>
  );
};

export default CitationPreview;
