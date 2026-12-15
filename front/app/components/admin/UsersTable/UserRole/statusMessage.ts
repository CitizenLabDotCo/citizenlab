import { HighestRole, IUserData } from 'api/users/types';

import blockUserMessages from 'components/admin/UserBlockModals/messages';

import { MessageDescriptor } from 'utils/cl-intl';

import messages from './messages';

const ROLE_MESSAGES: Record<HighestRole, MessageDescriptor> = {
  admin: messages.platformAdmin,
  super_admin: messages.platformAdmin,
  space_moderator: messages.spaceManager,
  project_folder_moderator: messages.folderManager,
  project_moderator: messages.projectManager,
  user: messages.registeredUser,
};

// A blocked user shows as blocked, whatever their role.
const getStatusMessage = (user: IUserData): MessageDescriptor => {
  if (user.attributes.blocked) return blockUserMessages.blocked;
  const highestRole = user.attributes.highest_role ?? 'user';

  return ROLE_MESSAGES[highestRole];
};

export default getStatusMessage;
