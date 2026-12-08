import React, { ReactNode } from 'react';

import SourceViewer from 'design-system/SourceViewer';

import { InputTerm } from 'api/phases/types';

import { useIntl } from 'utils/cl-intl';

import { OpenCitation } from './askAiState';
import messages from './messages';

interface Props {
  citation: OpenCitation;
  inputTerm: InputTerm;
  // In the full size chat the input opens next to the answer, so the pane
  // closes instead of going back to it.
  isBesideChat: boolean;
  // Draws a cited input, with the words the answer quotes from it marked.
  renderInput: (inputId: string, quote: string | undefined) => ReactNode;
  onMove: (step: 1 | -1) => void;
  onClose: () => void;
  onManage: (inputId: string) => void;
}

// An input an answer cites, opened from the chat, with the other cited inputs
// a step away.
const CitedInputPane = ({
  citation,
  inputTerm,
  isBesideChat,
  renderInput,
  onMove,
  onClose,
  onManage,
}: Props) => {
  const { formatMessage } = useIntl();
  const { inputIds, index, quotes } = citation;
  const inputId = inputIds[index];

  const position = formatMessage(messages.sourcePosition, {
    inputTerm,
    position: index + 1,
    count: inputIds.length,
  });
  const onPrevious = index > 0 ? () => onMove(-1) : undefined;
  const onNext = index < inputIds.length - 1 ? () => onMove(1) : undefined;
  const action = {
    label: formatMessage(messages.manageSource, { inputTerm }),
    onPress: () => onManage(inputId),
  };
  const input = renderInput(inputId, quotes[inputId]);

  if (isBesideChat) {
    return (
      <SourceViewer
        placement="beside"
        closeLabel={formatMessage(messages.closeSource)}
        onClose={onClose}
        position={position}
        previousLabel={formatMessage(messages.previousSource)}
        nextLabel={formatMessage(messages.nextSource)}
        onPrevious={onPrevious}
        onNext={onNext}
        action={action}
      >
        {input}
      </SourceViewer>
    );
  }

  return (
    <SourceViewer
      placement="panel"
      backLabel={formatMessage(messages.backToAnswer)}
      onBack={onClose}
      position={position}
      previousLabel={formatMessage(messages.previousSource)}
      nextLabel={formatMessage(messages.nextSource)}
      onPrevious={onPrevious}
      onNext={onNext}
      action={action}
    >
      {input}
    </SourceViewer>
  );
};

export default CitedInputPane;
