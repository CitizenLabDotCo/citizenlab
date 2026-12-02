import React from 'react';

import Icon from 'design-system/Icon';

import { IdeaChannel } from 'api/ideas/types';

import { useIntl } from 'utils/cl-intl';

import styles from './ChannelLabel.module.css';
import { CHANNEL_ICONS, CHANNEL_LABELS } from './channels';
import 'design-system/tokens.css';

interface Props {
  channel: IdeaChannel | undefined;
}

const ChannelLabel = ({ channel }: Props) => {
  const { formatMessage } = useIntl();

  if (!channel) return null;

  const icon = CHANNEL_ICONS[channel];

  return (
    <span className={styles.channel}>
      {icon && <Icon name={icon} className={styles.icon} />}
      {formatMessage(CHANNEL_LABELS[channel])}
    </span>
  );
};

export default ChannelLabel;
