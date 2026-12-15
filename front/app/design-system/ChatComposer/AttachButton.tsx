import React from 'react';

import { FileTrigger, InputContext } from 'react-aria-components';

import IconButton from '../IconButton';

export type Attach = {
  label: string;
  // MIME types and extensions, as for a file input's accept.
  acceptedFileTypes: string[];
  onSelect: (files: File[]) => void;
  // E.g. when the most files a message takes are added.
  disabledReason?: string;
};

// Add files in a chat composer: opens the computer's file picker.
const AttachButton = ({ attach }: { attach: Attach }) => {
  const button = (
    <IconButton
      variant="bordered"
      isRound
      icon="plus-16"
      aria-label={attach.label}
      disabledReason={attach.disabledReason}
    />
  );

  // A disabled + opens nothing: it only shows its reason.
  if (attach.disabledReason) return button;

  // The composer's text field hands its props to every input inside it, so
  // the file input would take the text's value and change handler without this.
  return (
    <InputContext.Provider value={null}>
      <FileTrigger
        acceptedFileTypes={attach.acceptedFileTypes}
        allowsMultiple
        onSelect={(list) => list && attach.onSelect(Array.from(list))}
      >
        {button}
      </FileTrigger>
    </InputContext.Provider>
  );
};

export default AttachButton;
