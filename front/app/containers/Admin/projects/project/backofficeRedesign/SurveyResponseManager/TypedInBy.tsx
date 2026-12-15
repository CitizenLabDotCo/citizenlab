import React from 'react';

import Text from 'design-system/Text';

import { IIdea } from 'api/ideas/types';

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
  const user = users?.find(({ id }) => id === typedInById);

  // None for a response given online, or typed in by a since deleted manager.
  if (!user) return null;

  return (
    <Text as="p" variant="small" tone="secondary">
      {formatMessage(messages.typedInBy, { name: getFullName(user) })}
    </Text>
  );
};

export default TypedInBy;
