import React from 'react';

import IconButton from 'design-system/IconButton';

import topicsMessages from 'containers/Admin/projects/project/topics/messages';

import { useIntl } from 'utils/cl-intl';

import messages from '../messages';

import 'design-system/tokens.css';

interface Props {
  internal: boolean;
  // Set when the tag can't be made public, such as a subtag of an internal tag.
  internalDisabledReason?: string;
  deleteDisabledReason?: string;
  onToggleInternal: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

const TagActions = ({
  internal,
  internalDisabledReason,
  deleteDisabledReason,
  onToggleInternal,
  onEdit,
  onDelete,
}: Props) => {
  const { formatMessage } = useIntl();

  return (
    <>
      <IconButton
        size={24}
        icon={internal ? 'eye-16' : 'eye-off-16'}
        aria-label={formatMessage(
          internal ? messages.makeTagPublic : messages.makeTagInternal
        )}
        disabledReason={internalDisabledReason}
        onPress={onToggleInternal}
      />
      <IconButton
        size={24}
        icon="square-pen-16"
        aria-label={formatMessage(topicsMessages.edit)}
        onPress={onEdit}
      />
      <IconButton
        size={24}
        icon="trash-2-16"
        aria-label={formatMessage(topicsMessages.delete)}
        disabledReason={deleteDisabledReason}
        onPress={onDelete}
      />
    </>
  );
};

export default TagActions;
