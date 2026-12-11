import React from 'react';

import Spinner from 'design-system/Spinner';

import { useIntl } from 'utils/cl-intl';

import styles from './LoadingMore.module.css';
import messages from './messages';
import 'design-system/tokens.css';

interface Props {
  isLoading: boolean;
}

// Under a Manage list's last row while its next page loads.
const LoadingMore = ({ isLoading }: Props) => {
  const { formatMessage } = useIntl();
  if (!isLoading) return null;

  return (
    <div className={styles.loadingMore}>
      <Spinner aria-label={formatMessage(messages.loadingMore)} />
    </div>
  );
};

export default LoadingMore;
