import React from 'react';

import { Button as AriaButton } from 'react-aria-components';

import { useIntl } from 'utils/cl-intl';

import Icon, { IconName } from '../Icon';

import styles from './FilterChip.module.css';
import messages from './messages';
import '../tokens.css';

type FilterChipProps =
  // Field │ operator │ value, e.g. "Auto tags │ is │ Cycling".
  | {
      label: string;
      icon?: IconName;
      operator: string;
      value: string;
      onRemove: () => void;
    }
  // A preset that reads as its own name, e.g. "New comments".
  | {
      label: string;
      icon?: IconName;
      operator?: undefined;
      value?: undefined;
      onRemove: () => void;
    };

const FilterChip = ({
  label,
  icon,
  operator,
  value,
  onRemove,
}: FilterChipProps) => {
  const { formatMessage } = useIntl();

  return (
    <span className={styles.chip}>
      <span className={styles.field}>
        {icon && <Icon name={icon} className={styles.icon} />}
        {label}
      </span>
      {operator !== undefined && (
        <span className={`${styles.segment} ${styles.operator}`}>
          {operator}
        </span>
      )}
      {value !== undefined && (
        <span className={`${styles.segment} ${styles.value}`} title={value}>
          {value}
        </span>
      )}
      <AriaButton
        className={styles.remove}
        onPress={onRemove}
        aria-label={formatMessage(messages.removeFilter)}
      >
        <Icon name="x-16" className={styles.icon} />
      </AriaButton>
    </span>
  );
};

export default FilterChip;
