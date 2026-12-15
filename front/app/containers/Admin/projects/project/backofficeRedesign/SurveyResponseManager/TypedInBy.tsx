import React from 'react';

import Text from 'design-system/Text';

import { IIdeaData } from 'api/ideas/types';
import useUserById from 'api/users/useUserById';

import { useIntl } from 'utils/cl-intl';
import { getFullName } from 'utils/textUtils';

import messages from './messages';

interface Props {
  response: IIdeaData;
}

// The manager who typed in a response received on paper, by phone…
// Only moderators get the relationship, so residents never see it.
const TypedInBy = ({ response }: Props) => {
  const { formatMessage } = useIntl();
  const typedInById = response.relationships.typed_in_by?.data?.id;
  const { data: user } = useUserById(typedInById);

  // A deleted manager leaves no link, so there is always someone to name.
  if (!user) return null;

  return (
    <Text as="p" variant="small" tone="secondary">
      {formatMessage(messages.typedInBy, { name: getFullName(user.data) })}
    </Text>
  );
};

export default TypedInBy;
