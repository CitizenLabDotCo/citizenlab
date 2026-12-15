import React, { useState } from 'react';

import { Box, Button, fontSizes } from '@citizenlab/cl2-component-library';

import useAuthUser from 'api/me/useAuthUser';
import { IUserData } from 'api/users/types';

import { FormattedMessage } from 'utils/cl-intl';
import { isAdmin } from 'utils/permissions/roles';

import AssignedItemsModal from './AssignedItemsModal';
import messages from './messages';
import getStatusMessage from './statusMessage';

interface Props {
  user: IUserData;
}

const UserRole = ({ user }: Props) => {
  const { data: authUser } = useAuthUser();
  const [modalOpened, setModalOpened] = useState(false);
  const authUserIsAdmin = isAdmin(authUser);

  return (
    <>
      <Box>
        <FormattedMessage {...getStatusMessage(user)} />
        {user.attributes.highest_role !== 'user' && (
          <Box display="flex">
            <Button
              buttonStyle="text"
              icon="chevron-down"
              iconPos="right"
              fontSize={`${fontSizes.s}px`}
              p="0px"
              iconSize="18px"
              disabled={!authUserIsAdmin}
              onClick={() => {
                setModalOpened(true);
              }}
            >
              <FormattedMessage {...messages.seeAssignedItems} />
            </Button>
          </Box>
        )}
      </Box>
      <AssignedItemsModal
        user={user}
        opened={modalOpened}
        close={() => setModalOpened(false)}
      />
    </>
  );
};

export default UserRole;
