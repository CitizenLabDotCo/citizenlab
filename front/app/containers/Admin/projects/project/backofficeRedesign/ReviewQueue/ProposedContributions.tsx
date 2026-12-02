import React from 'react';

import Checkbox from 'design-system/Checkbox';
import Text from 'design-system/Text';

import { Contribution } from 'api/input_review_items/types';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';
import styles from './ReviewQueue.module.css';

interface Props {
  contributions: Contribution[];
  selection: number[];
  onToggle: (index: number) => void;
}

/** The separate contributions AI found, for the manager to pick from. */
const ProposedContributions = ({
  contributions,
  selection,
  onToggle,
}: Props) => {
  const { formatMessage } = useIntl();

  if (contributions.length === 0) {
    return (
      <Text variant="body" tone="secondary">
        {formatMessage(messages.noContributions)}
      </Text>
    );
  }

  return (
    <>
      <Text variant="uiStrong" tone="primary">
        {formatMessage(messages.foundContributions, {
          count: contributions.length,
        })}
      </Text>
      {contributions.map((contribution, index) => (
        <div key={index} className={styles.contribution}>
          <Checkbox
            isSelected={selection.includes(index)}
            onChange={() => onToggle(index)}
          >
            {contribution.text}
          </Checkbox>
          {contribution.author_label && (
            <span className={styles.contributionMeta}>
              {formatMessage(messages.contributionFrom, {
                author: contribution.author_label,
              })}
            </span>
          )}
        </div>
      ))}
    </>
  );
};

export default ProposedContributions;
