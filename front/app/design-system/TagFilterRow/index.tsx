import React, { ReactNode } from 'react';

import Checkbox from '../Checkbox';
import Icon, { IconName } from '../Icon';
import Tooltip from '../Tooltip';
import UnstyledButton from '../UnstyledButton';

import styles from './TagFilterRow.module.css';
import '../tokens.css';

type Props = {
  label: string;
  count: number;
  // Filters the list by this row alone; pressed again, clears it.
  onPress: () => void;
  // The list is filtered by this row.
  isCurrent?: boolean;
  // Explains the label on hover, e.g. where the tag comes from.
  labelTooltip?: string;
  // Before the label, with what it means, e.g. an eye on a tag residents see.
  icon?: { name: IconName; label: string };
  // A second line under the label, e.g. who set the tag.
  detail?: string;
  // A tag adds itself to the filter with a box, shown on hover and focus.
  filterCheck?: {
    isSelected: boolean;
    onChange: (isSelected: boolean) => void;
    // e.g. "Add Culture to the filter".
    label: string;
  };
  // The count as a bar under the label, from 0 to 1 (the largest count).
  share?: number;
  // A ghost IconButton opening the row's menu; shown on hover and focus.
  actions?: ReactNode;
};

// One row of a card's tag list: a tag, or a group like "All ideas", with
// its count. A press filters the list by the row.
const TagFilterRow = ({
  label,
  count,
  onPress,
  isCurrent = false,
  labelTooltip,
  icon,
  detail,
  filterCheck,
  share,
  actions,
}: Props) => {
  const button = (
    <UnstyledButton
      className={styles.label}
      aria-pressed={isCurrent}
      onPress={onPress}
    >
      {icon && (
        <Icon
          name={icon.name}
          className={styles.icon}
          aria-label={icon.label}
        />
      )}
      <span className={styles.text}>
        <span className={styles.name}>{label}</span>
        {detail && <span className={styles.detail}>{detail}</span>}
      </span>
      <span className={styles.count}>{count}</span>
    </UnstyledButton>
  );

  return (
    <div
      className={styles.row}
      data-current={isCurrent || undefined}
      data-detail={detail ? true : undefined}
    >
      <span className={styles.check}>
        {filterCheck && (
          <Checkbox
            aria-label={filterCheck.label}
            isSelected={filterCheck.isSelected}
            onChange={filterCheck.onChange}
          />
        )}
      </span>
      {labelTooltip ? (
        <Tooltip content={labelTooltip}>{button}</Tooltip>
      ) : (
        button
      )}
      <span className={styles.actions}>{actions}</span>
      {share !== undefined && (
        <span className={styles.bar} aria-hidden>
          <span
            className={styles.barFill}
            style={{ width: `${Math.round(share * 100)}%` }}
          />
        </span>
      )}
    </div>
  );
};

export default TagFilterRow;
