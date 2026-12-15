import React, { useState } from 'react';

import Button from 'design-system/Button';
import Text from 'design-system/Text';

import { IUserData } from 'api/users/types';

import AssignedItemsModal from 'components/admin/UsersTable/UserRole/AssignedItemsModal';
import roleMessages from 'components/admin/UsersTable/UserRole/messages';
import getStatusMessage from 'components/admin/UsersTable/UserRole/statusMessage';

import { useIntl } from 'utils/cl-intl';
import { usePermission } from 'utils/permissions';

import styles from './Audience.module.css';

interface Props {
  user: IUserData;
}

const ParticipantRole = ({ user }: Props) => {
  const { formatMessage } = useIntl();
  const [isOpen, setIsOpen] = useState(false);
  // Assigned items are managed on the platform Users page.
  const canManageUsers = usePermission({
    item: { type: 'route', path: '/admin/users' },
    action: 'access',
  });
  const hasAssignedItems = user.attributes.highest_role !== 'user';

  return (
    <span className={styles.role}>
      <Text as="span" variant="ui">
        {formatMessage(getStatusMessage(user))}
      </Text>
      {hasAssignedItems && canManageUsers && (
        <>
          <Button
            variant="quietSubtle"
            size={28}
            trailingIcon="chevron-down-16"
            onPress={() => setIsOpen(true)}
          >
            {formatMessage(roleMessages.seeAssignedItems)}
          </Button>
          <AssignedItemsModal
            user={user}
            opened={isOpen}
            close={() => setIsOpen(false)}
          />
        </>
      )}
    </span>
  );
};

export default ParticipantRole;
