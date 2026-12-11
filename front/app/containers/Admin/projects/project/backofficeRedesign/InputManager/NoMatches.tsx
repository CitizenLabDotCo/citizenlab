import React from 'react';

import Button from 'design-system/Button';
import DesignSystemEmptyState from 'design-system/EmptyState';
import Text from 'design-system/Text';

import postManagerMessages from 'components/admin/PostManager/messages';

import { useIntl } from 'utils/cl-intl';

import styles from './EmptyState.module.css';
import messages from './messages';

interface Props {
  onClearFilters: () => void;
  /** A search is part of what returned nothing, so the copy talks about it. */
  hasSearch?: boolean;
}

const NoMatches = ({ onClearFilters, hasSearch = false }: Props) => {
  const { formatMessage } = useIntl();

  return (
    <DesignSystemEmptyState>
      <span className={styles.noMatch}>
        <Text as="span" variant="uiStrong" tone="primary">
          {formatMessage(
            hasSearch
              ? messages.noSearchMatches
              : postManagerMessages.noFilteredResults
          )}
        </Text>
        <span>
          {formatMessage(
            hasSearch
              ? messages.noSearchMatchesDescription
              : postManagerMessages.resetInputFiltersDescription
          )}
        </span>
        <span>
          <Button onPress={onClearFilters}>
            {formatMessage(
              hasSearch
                ? messages.clearSearchAndFilters
                : postManagerMessages.resetFiltersButton
            )}
          </Button>
        </span>
      </span>
    </DesignSystemEmptyState>
  );
};

export default NoMatches;
