import React from 'react';

import { IconName } from 'design-system/Icon';
import IconButton from 'design-system/IconButton';
import Menu, { MenuItem, MenuTrigger } from 'design-system/Menu';

import { IUserData } from 'api/users/types';

import usersMessages from 'containers/Admin/users/messages';

import useUserActions, {
  UserActionId,
} from 'components/admin/UsersTable/ActionsMenu/useUserActions';

import { useIntl } from 'utils/cl-intl';

const ICONS: Record<UserActionId, IconName> = {
  'see-profile': 'eye-16',
  'unblock-user': 'lock-16',
  'block-user': 'lock-16',
  'set-admin': 'shield-16',
  'set-moderator': 'users-16',
  'set-normal-user': 'user-16',
  'delete-user': 'trash-2-16',
};

interface Props {
  user: IUserData;
}

// The same actions as a row on the platform Users page. Their dialogs are
// still the Users page ones.
const ParticipantActions = ({ user }: Props) => {
  const { formatMessage } = useIntl();
  const userActions = useUserActions(user);

  if (!userActions || userActions.actions.length === 0) return null;

  const label = formatMessage(usersMessages.options);

  return (
    <>
      <MenuTrigger>
        <IconButton icon="more-horizontal-16" aria-label={label} />
        <Menu aria-label={label} placement="bottom end">
          {userActions.actions.map(({ id, label: itemLabel, onAction }) => (
            <MenuItem
              key={id}
              id={id}
              icon={ICONS[id]}
              variant={id === 'delete-user' ? 'danger' : 'default'}
              onAction={onAction}
            >
              {itemLabel}
            </MenuItem>
          ))}
        </Menu>
      </MenuTrigger>
      {userActions.modals}
    </>
  );
};

export default ParticipantActions;
