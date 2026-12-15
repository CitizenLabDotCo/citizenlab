import React from 'react';

import Text from 'design-system/Text';

import { IIdea } from 'api/ideas/types';
import useUserById from 'api/users/useUserById';

import { useIntl } from 'utils/cl-intl';
import { groupIncludedResources } from 'utils/cl-react-query/groupIncludedResources';
import { getFullName } from 'utils/textUtils';

import messages from './messages';

interface Props {
  response: IIdea;
}

// The manager who typed in a response received on paper, by phone…
// Only moderators get the relationship and its user, so residents never see it.
const TypedInBy = ({ response }: Props) => {
  const { formatMessage } = useIntl();
  const typedInById = response.data.relationships.typed_in_by?.data?.id;
  const users = groupIncludedResources(response.included ?? []).user;
  const includedUser = users?.find(({ id }) => id === typedInById);

  // A refetched list puts its own copy of the response in the cache, without
  // `included`, e.g. after adding a response or editing its answers. The user
  // it included is cached on its own, so this mostly asks for nothing.
  const { data: cachedUser } = useUserById(
    includedUser ? undefined : typedInById
  );
  const user = includedUser ?? cachedUser?.data;

  // None for a response given online, or typed in by a since deleted manager.
  if (!user) return null;

  return (
    <Text as="p" variant="small" tone="secondary">
      {formatMessage(messages.typedInBy, { name: getFullName(user) })}
    </Text>
  );
};

export default TypedInBy;
