import React, { useState } from 'react';

import Modal from 'design-system/Modal';
import TextField from 'design-system/TextField';

import { IInputTopicData } from 'api/input_topics/types';
import useUpdateInputTopic from 'api/input_topics/useUpdateInputTopic';

import useLocalize from 'hooks/useLocalize';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';
import { isTagNameTaken } from './tagNames';

interface Props {
  projectId: string;
  tag: IInputTopicData;
  // The project's tags, whose names a tag can't take.
  topics: IInputTopicData[];
  onClose: () => void;
}

const FORM_ID = 'rename-auto-tag';

/** Renames an auto tag. A taken name keeps the modal open and says so. */
const RenameTagModal = ({ projectId, tag, topics, onClose }: Props) => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const [name, setName] = useState(localize(tag.attributes.title_multiloc));
  const [error, setError] = useState<string>();
  const { mutate: update, isPending } = useUpdateInputTopic();

  const save = () => {
    const trimmed = name.trim();
    if (isTagNameTaken(trimmed, topics, tag.id)) {
      setError(formatMessage(messages.tagNameTaken));
      return;
    }

    // An auto tag has a name, not a translation: every language gets it.
    const titles = Object.keys(tag.attributes.title_multiloc);
    update(
      {
        projectId,
        id: tag.id,
        title_multiloc: Object.fromEntries(
          titles.map((locale) => [locale, trimmed])
        ),
      },
      {
        onSuccess: onClose,
        onError: () => setError(formatMessage(messages.tagChangeFailed)),
      }
    );
  };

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
