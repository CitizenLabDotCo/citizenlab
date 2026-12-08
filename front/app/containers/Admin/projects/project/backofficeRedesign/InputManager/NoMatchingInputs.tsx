import React from 'react';

import Button from 'design-system/Button';
import DesignSystemEmptyState from 'design-system/EmptyState';
import Text from 'design-system/Text';

import { useIntl } from 'utils/cl-intl';

import styles from './EmptyState.module.css';
import messages from './messages';
import useInputTermLabels from './useInputTermLabels';

interface Props {
  onClearFilters: () => void;
}

// Filters or a search that list none of the phase's inputs. The filter chips
// stay above, so only clearing them is offered here.
const NoMatchingInputs = ({ onClearFilters }: Props) => {
  const { formatMessage } = useIntl();
  const { inputTerm } = useInputTermLabels();

  return (
    <DesignSystemEmptyState>
      <span className={styles.content}>
        <Text as="span" variant="ui" tone="secondary">
          {formatMessage(messages.noMatchingInputs, { inputTerm })}
        </Text>
        <span>
          <Button variant="quiet" onPress={onClearFilters}>
            {formatMessage(messages.clearFilters)}
          </Button>
        </span>
      </span>
    </DesignSystemEmptyState>
  );
};

export default NoMatchingInputs;
