import React from 'react';

import StatRow from 'design-system/StatRow';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';

interface Props {
  count: number;
  isShowing: boolean;
  onToggle: () => void;
}

/** The count of inputs in the bin. Pressed, it shows the bin in the list. */
const DeletedStat = ({ count, isShowing, onToggle }: Props) => {
  const { formatMessage } = useIntl();
  const label = formatMessage(messages.deleted);

  return count > 0 || isShowing ? (
    <StatRow
      label={label}
      value={count}
      onPress={onToggle}
      isPressed={isShowing}
    />
  ) : (
    <StatRow label={label} value={count} />
  );
};

export default DeletedStat;
