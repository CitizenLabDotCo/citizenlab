import React from 'react';

import { useIntl } from 'utils/cl-intl';

import styles from './AskAi.module.css';
import messages from './messages';
import useCitedInputTitle from './useCitedInputTitle';

interface Props {
  inputId: string;
  number: number;
}

// What a citation's tooltip says: the cited input, and what a press does.
// The tooltip only renders while open, so the input loads on hover.
const CitationPreview = ({ inputId, number }: Props) => {
  const { formatMessage } = useIntl();
  const title = useCitedInputTitle(inputId, number);

  return (
    <span className={styles.citationPreview}>
      {title && <span className={styles.citationTitle}>{title}</span>}
      <span>{formatMessage(messages.openThisInput)}</span>
    </span>
  );
};

export default CitationPreview;
