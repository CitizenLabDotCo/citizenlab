import React from 'react';

import { IUserData } from 'api/users/types';

import MoreActionsMenu, { IAction } from 'components/UI/MoreActionsMenu';

import useUserActions, { UserActionId } from './useUserActions';

const ICONS: Record<UserActionId, IAction['icon']> = {
  'see-profile': 'eye',
  'unblock-user': 'user-circle',
  'block-user': 'halt',
  'set-admin': 'shield-checkered',
  'set-moderator': 'user-check',
  'set-normal-user': 'user-circle',
  'delete-user': 'delete',
};

interface Props {
  user: IUserData;
}

const ActionsMenu = ({ user }: Props) => {
  const userActions = useUserActions(user);

  if (!userActions) return null;

  const actions: IAction[] = userActions.actions.map(
    ({ id, label, onAction }) => ({
      handler: onAction,
      label,
      icon: ICONS[id],
    })
  );

  return (
    <>
      <MoreActionsMenu showLabel={false} actions={actions} />
      {userActions.modals}
    </>
  );
};

export default ActionsMenu;
