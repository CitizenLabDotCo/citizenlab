import React from 'react';

import BarRow from 'design-system/BarRow';
import DashboardCard from 'design-system/DashboardCard';
import EmptyState from 'design-system/EmptyState';

import styles from './Audience.module.css';

export type ShareRow = {
  name: string;
  value: number;
  percentage: number;
  color: string;
};

interface Props {
  title: string;
  rows?: ShareRow[];
  noData: string;
}

// One traffic breakdown (sources, languages, devices) as share bars.
const ShareCard = ({ title, rows, noData }: Props) => (
  <DashboardCard title={title}>
    {rows && rows.length === 0 ? (
      <EmptyState context="card">{noData}</EmptyState>
    ) : (
      <div className={styles.bars}>
        {rows?.map((row) => (
          <BarRow
            key={row.name}
            label={row.name}
            value={`${row.percentage}% · ${row.value}`}
            share={row.percentage / 100}
            color={row.color}
          />
        ))}
      </div>
    )}
  </DashboardCard>
);

export default ShareCard;
