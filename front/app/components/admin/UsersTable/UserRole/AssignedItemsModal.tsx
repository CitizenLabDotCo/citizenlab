import React from 'react';

import { IUserData } from 'api/users/types';

import Modal from 'components/UI/Modal';

import UserAssignedItems from './UserAssignedItems';

interface Props {
  user: IUserData;
  opened: boolean;
  close: () => void;
}

const AssignedItemsModal = ({ user, opened, close }: Props) => (
  <Modal
    opened={opened}
    close={close}
    ariaLabelledBy="assigned-items-modal-title"
  >
    <UserAssignedItems user={user} />
  </Modal>
);

export default AssignedItemsModal;
