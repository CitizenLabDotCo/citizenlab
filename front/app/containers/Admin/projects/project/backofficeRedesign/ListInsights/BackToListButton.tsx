import React from 'react';

import Button from 'design-system/Button';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';

interface Props {
  onPress: () => void;
}

const BackToListButton = ({ onPress }: Props) => {
  const { formatMessage } = useIntl();

  return (
    <Button
      variant="secondary"
      size={28}
      icon="arrow-left-16"
      onPress={onPress}
    >
      {formatMessage(messages.backToList)}
    </Button>
  );
};

export default BackToListButton;
