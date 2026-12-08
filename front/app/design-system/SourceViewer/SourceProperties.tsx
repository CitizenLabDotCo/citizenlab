import React, { ReactNode } from 'react';

import styles from './SourceViewer.module.css';

type Props = {
  // In order, e.g. Status, Assignee, Source, Auto tags. A property without a
  // value is left out.
  items: { label: string; value: ReactNode }[];
};

// What the source is in the manager's workflow, read-only.
const SourceProperties = ({ items }: Props) => {
  const shown = items.filter(({ value }) => value !== null && value !== false);
  if (shown.length === 0) return null;

  return (
    <dl className={styles.properties}>
      {shown.map(({ label, value }) => (
        <div key={label} className={styles.property}>
          <dt className={styles.label}>{label}</dt>
          <dd className={styles.value}>{value}</dd>
        </div>
      ))}
    </dl>
  );
};

export default SourceProperties;
