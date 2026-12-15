import React, { ReactNode } from 'react';

import styles from './SourceViewer.module.css';

type Props = {
  // In order, e.g. Status, Assignee, Source, Auto tags. A property without a
  // value shows its emptyLabel (e.g. "No auto tags"), or is left out.
  items: { label: string; value: ReactNode; emptyLabel?: string }[];
};

// What the source is in the manager's workflow, read-only.
const SourceProperties = ({ items }: Props) => {
  const hasValue = (value: ReactNode) => value !== null && value !== false;
  const shown = items.filter(
    ({ value, emptyLabel }) => hasValue(value) || emptyLabel
  );
  if (shown.length === 0) return null;

  return (
    <dl className={styles.properties}>
      {shown.map(({ label, value, emptyLabel }) => (
        <div key={label} className={styles.property}>
          <dt className={styles.label}>{label}</dt>
          {hasValue(value) ? (
            <dd className={styles.value}>{value}</dd>
          ) : (
            <dd className={styles.empty}>{emptyLabel}</dd>
          )}
        </div>
      ))}
    </dl>
  );
};

export default SourceProperties;
