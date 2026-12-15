import React, { useState } from 'react';

import Modal from 'design-system/Modal';
import TextField from 'design-system/TextField';

import useUpdateAnalysisTag from 'api/analysis_tags/useUpdateAnalysisTag';
import useInvalidateAutoTags from 'api/phase_auto_tags/useInvalidateAutoTags';

import { useIntl } from 'utils/cl-intl';

import { isNameTaken } from './analysisErrors';
import messages from './messages';

interface Props {
  analysisId: string;
  tag: { id: string; name: string };
  onClose: () => void;
}

const FORM_ID = 'rename-auto-tag';

/**
 * Renames an auto tag, as the AI analysis does. A taken name keeps the modal
 * open and says so.
 */
const RenameTagModal = ({ analysisId, tag, onClose }: Props) => {
  const { formatMessage } = useIntl();
  const [name, setName] = useState(tag.name);
  const [error, setError] = useState<string>();
  const { mutate: update, isPending } = useUpdateAnalysisTag();
  const invalidateAutoTags = useInvalidateAutoTags();

  const save = () =>
    update(
      { analysisId, id: tag.id, name: name.trim() },
      {
        onSuccess: () => {
          invalidateAutoTags();
          onClose();
        },
        onError: (updateError) =>
          setError(
            formatMessage(
              isNameTaken(updateError)
                ? messages.tagNameTaken
                : messages.tagChangeFailed
            )
          ),
      }
    );

  return (
    <Modal
      isOpen
      onOpenChange={(isOpen) => !isOpen && onClose()}
      title={formatMessage(messages.renameTag)}
      size={560}
      primaryAction={{
        label: formatMessage(messages.save),
        type: 'submit',
        form: FORM_ID,
        isPending,
        isDisabled: !name.trim(),
      }}
      secondaryAction={{
        label: formatMessage(messages.cancel),
        onPress: (close) => close(),
      }}
    >
      <form
        id={FORM_ID}
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <TextField
          label={formatMessage(messages.tagName)}
          value={name}
          onChange={(value) => {
            setName(value);
            setError(undefined);
          }}
          isInvalid={!!error}
          errorMessage={error}
          autoFocus
        />
      </form>
    </Modal>
  );
};

export default RenameTagModal;
