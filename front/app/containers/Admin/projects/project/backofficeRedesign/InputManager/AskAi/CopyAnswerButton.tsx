import React, { useEffect, useRef, useState } from 'react';

import IconButton from 'design-system/IconButton';

import { useIntl } from 'utils/cl-intl';

import { plainAnswer } from './citations';
import messages from './messages';

// How long the button says it copied.
const COPIED_FOR = 2000;

interface Props {
  answer: string;
}

// Copies an answer without its citations.
const CopyAnswerButton = ({ answer }: Props) => {
  const { formatMessage } = useIntl();
  const [copied, setCopied] = useState(false);
  const copiedTimer = useRef<number>();

  useEffect(() => () => window.clearTimeout(copiedTimer.current), []);

  const copy = async () => {
    await navigator.clipboard.writeText(plainAnswer(answer));
    setCopied(true);
    window.clearTimeout(copiedTimer.current);
    copiedTimer.current = window.setTimeout(() => setCopied(false), COPIED_FOR);
  };

  return (
    <IconButton
      icon={copied ? 'check-14' : 'copy-16'}
      aria-label={formatMessage(copied ? messages.copied : messages.copy)}
      onPress={copy}
    />
  );
};

export default CopyAnswerButton;
