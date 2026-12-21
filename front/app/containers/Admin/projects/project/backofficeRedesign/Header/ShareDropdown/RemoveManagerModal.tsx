import React from 'react';

import Modal from 'design-system/Modal';

import useDeleteProjectModerator from 'api/project_moderators/useDeleteProjectModerator';
import { IUserData } from 'api/users/types';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';
import styles from './ShareDropdown.module.css';
import 'design-system/tokens.css';

interface Props {
  projectId: string;
  user: IUserData;
  onClose: () => void;
}

const RemoveManagerModal = ({ projectId, user, onClose }: Props) => {
  const { formatMessage } = useIntl();
  const { mutate: deleteProjectModerator, isPending } =
    useDeleteProjectModerator();

  const { first_name, last_name, email, invite_status } = user.attributes;
  const fullName = [first_name, last_name].filter(Boolean).join(' ');
  // Someone who has not accepted their invite has no name to show yet.
  const name = invite_status === 'pending' && email ? email : fullName;

  const handleRemove = () => {
    deleteProjectModerator(
      { projectId, userId: user.id },
      { onSuccess: onClose }
    );
  };

  return (
    <Modal
      size={440}
      isOpen
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
      title={formatMessage(messages.shareRemoveManagerTitle)}
      primaryAction={{
        label: formatMessage(messages.shareRemoveManager),
        onPress: handleRemove,
        isPending,
        'data-cy': 'e2e-share-confirm-remove-manager',
      }}
      secondaryAction={{
        label: formatMessage(messages.shareRemoveManagerCancel),
      }}
    >
      <p className={styles.removeText}>
        {formatMessage(messages.shareRemoveManagerText, { name })}
      </p>
    </Modal>
  );
};

export default RemoveManagerModal;
