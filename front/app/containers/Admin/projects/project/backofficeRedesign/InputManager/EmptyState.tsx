import React from 'react';

import DesignSystemEmptyState from 'design-system/EmptyState';
import Text from 'design-system/Text';

import { IPhaseData } from 'api/phases/types';

import { useIntl } from 'utils/cl-intl';
import { pastPresentOrFuture } from 'utils/dateUtils';

import styles from './EmptyState.module.css';
import messages from './messages';
import OfflineFormsButton from './SideColumn/OfflineFormsButton';

interface Props {
  phase: IPhaseData;
}

// A phase without inputs: before it opens, it says when it will; once open,
// inputs collected elsewhere can be imported.
const EmptyState = ({ phase }: Props) => {
  const { formatMessage, formatDate } = useIntl();
  const {
    input_term: inputTerm,
    start_at: startAt,
    end_at: endAt,
    participation_method: participationMethod,
  } = phase.attributes;

  if (pastPresentOrFuture([startAt, endAt]) === 'future') {
    return (
      <DesignSystemEmptyState>
        {formatMessage(messages.phaseStartsOn, {
          inputTerm,
          startDate: formatDate(startAt, {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          }),
        })}
      </DesignSystemEmptyState>
    );
  }

  return (
    <DesignSystemEmptyState>
      <span className={styles.content}>
        <Text as="span" variant="ui" tone="secondary">
          {formatMessage(messages.noInputsYet, { inputTerm })}
        </Text>
        <span>
          <OfflineFormsButton
            participationMethod={participationMethod}
            label={formatMessage(messages.importInputs, { inputTerm })}
          />
        </span>
      </span>
    </DesignSystemEmptyState>
  );
};

export default EmptyState;
