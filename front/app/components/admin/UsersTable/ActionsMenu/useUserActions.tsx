import React, { useState } from 'react';

import useAuthUser from 'api/me/useAuthUser';
import checkIfUserExceedsSeats from 'api/users/checkIfUserExceedsSeats';
import { IUserData } from 'api/users/types';
import useUpdateUser from 'api/users/useUpdateUser';

import useFeatureFlag from 'hooks/useFeatureFlag';

import blockUserMessages from 'components/admin/UserBlockModals/messages';

import { useIntl } from 'utils/cl-intl';
import clHistory from 'utils/cl-router/history';
import { usePermission } from 'utils/permissions';
import { isAdmin, isRegularUser } from 'utils/permissions/roles';

import messages from './messages';
import Modals from './Modals';
import { ModalName, Action } from './types';
import useAssignModerator, { Resources } from './useAssignModerator';

export type UserActionId = 'see-profile' | Action;

export interface UserAction {
  id: UserActionId;
  label: string;
  onAction: () => void;
}

// What an admin can do to a user row, and the dialogs those actions open.
// Each users table draws its own menu from these.
const useUserActions = (user: IUserData) => {
  const { formatMessage } = useIntl();
  const { data: authUser } = useAuthUser();
  const isUserBlockingEnabled = useFeatureFlag({
    name: 'user_blocking',
  });
  const [modalOpened, setModalOpened] = useState<ModalName | null>(null);
  const { mutate: updateUser } = useUpdateUser();
  const assignModerator = useAssignModerator();
  const canManageUserInRow = usePermission({ item: user, action: 'manage' });

  const [resourcesForModeratorAssignment, setResourcesForModeratorAssignment] =
    useState<Resources | null>(null);

  if (!authUser) return null;

  const isUserInRowAdmin = isAdmin({ data: user });
  const isUserInRowModerator = !isRegularUser({ data: user });
  const userInRowHasRegistered = user.attributes.invite_status !== 'pending';
  const userInRowIsCurrentUser = user.id === authUser.data.id;

  const handleMakeAdmin = () => {
    updateUser({
      userId: user.id,
      roles: [...(user.attributes.roles ?? []), { type: 'admin' }],
    });
  };

  const handleOnAssignModerator = async (resources: Resources) => {
    const shouldOpenModal = await checkIfUserExceedsSeats({
      user_id: user.id,
      seat_type: 'moderator',
    });

    if (shouldOpenModal) {
      setResourcesForModeratorAssignment(resources);
      setModalOpened('seat-limit-reached-moderator');
    } else {
      assignModerator(user, resources);
      setModalOpened(null);
    }
  };

  const onAction = async (action: Action) => {
    switch (action) {
      case 'block-user':
        setModalOpened('block-user');
        break;
      case 'unblock-user':
        setModalOpened('unblock-user');
        break;
      case 'delete-user':
        setModalOpened('delete-user');
        break;
      case 'set-admin': {
        const shouldOpenModal = await checkIfUserExceedsSeats({
          user_id: user.id,
          seat_type: 'admin',
        });

        if (shouldOpenModal) {
          setModalOpened('seat-limit-reached-admin');
        } else {
          handleMakeAdmin();
        }
        break;
      }
      case 'set-moderator':
        setModalOpened('set-moderator');
        break;
      case 'set-normal-user':
        updateUser({
          userId: user.id,
          roles: [],
        });
        break;
      default:
        break;
    }
  };

  const getActions = (): UserAction[] => {
    const showProfileAction: UserAction = {
      id: 'see-profile',
      onAction: () => {
        clHistory.push(`/profile/${user.id}`);
      },
      label: formatMessage(messages.seeProfile),
    };

    const userBlockingRelatedActions: UserAction[] =
      isUserBlockingEnabled && !userInRowIsCurrentUser
        ? [
            user.attributes.blocked
              ? {
                  id: 'unblock-user',
                  onAction: () => onAction('unblock-user'),
                  label: formatMessage(blockUserMessages.unblockAction),
                }
              : {
                  id: 'block-user',
                  onAction: () => onAction('block-user'),
                  label: formatMessage(blockUserMessages.blockAction),
                },
          ]
        : [];

    const getSeatChangeActions = (): UserAction[] => {
      const setAsAdminAction: UserAction = {
        id: 'set-admin',
        onAction: () => onAction('set-admin'),
        label: formatMessage(messages.setAsAdmin),
      };

      const setSetAsProjectModeratorAction: UserAction = {
        id: 'set-moderator',
        onAction: () => onAction('set-moderator'),
        label: formatMessage(messages.assignAsManager),
      };

      const setAsNormalUserAction: UserAction = {
        id: 'set-normal-user',
        onAction: () => onAction('set-normal-user'),
        label: formatMessage(messages.setAsNormalUser),
      };

      if (userInRowIsCurrentUser) {
        if (isUserInRowAdmin) {
          return [setSetAsProjectModeratorAction];
        }

        return [];
      }

      if (isUserInRowAdmin) {
        return [setAsNormalUserAction, setSetAsProjectModeratorAction];
      } else if (isUserInRowModerator) {
        return [
          setAsNormalUserAction,
          setAsAdminAction,
          setSetAsProjectModeratorAction,
        ];
      } else {
        return [setAsAdminAction, setSetAsProjectModeratorAction];
      }
    };

    const deleteUserAction: UserAction = {
      id: 'delete-user',
      onAction: () => {
        if (userInRowIsCurrentUser) {
          window.alert(formatMessage(messages.youCantDeleteYourself));
        } else {
          onAction('delete-user');
        }
      },
      label: formatMessage(messages.deleteUser),
    };

    if (userInRowHasRegistered) {
      return canManageUserInRow
        ? [
            showProfileAction,
            ...getSeatChangeActions(),
            deleteUserAction,
            ...userBlockingRelatedActions,
          ]
        : [showProfileAction]; // Managers, and admins on a super admin, can only see the profile
    }

    return canManageUserInRow ? [deleteUserAction] : []; // Managers, and admins on a super admin, cannot delete
  };

  const modals = (
    <Modals
      modalOpened={modalOpened}
      user={user}
      closeModal={() => setModalOpened(null)}
      onAcceptIncreasedSeatLimitForAdmin={handleMakeAdmin}
      onAssignModerator={handleOnAssignModerator}
      onAcceptIncreasedSeatLimitForModerator={() => {
        if (resourcesForModeratorAssignment) {
          assignModerator(user, resourcesForModeratorAssignment);
          setResourcesForModeratorAssignment(null);
        }
      }}
    />
  );

  return { actions: getActions(), modals };
};

export default useUserActions;
