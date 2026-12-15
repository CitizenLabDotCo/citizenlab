import React from 'react';

import Skeleton from 'design-system/Skeleton';

import sideStyles from '../InputManager/SideColumn/SideColumn.module.css';
import ManageLayout from '../Phase/ManageLayout';

import ListRowsSkeleton from './ListRowsSkeleton';
import StatsSkeleton from './StatsSkeleton';
import styles from './WorkspaceSkeleton.module.css';

const ACTIONS = [0, 1, 2];
// The idea and survey lists: Auto-tag and Channels.
const INPUT_CARDS = [0, 1];

interface Props {
  // The idea or survey list: its two cards, its toolbar (List and Map,
  // search and filter, import, export and add) and the Ask AI strip.
  listsInputs?: boolean;
}

const square = <Skeleton width={32} height={32} radius={6} />;

// Manage while it loads: the counts and actions beside the list.
const ManageSkeleton = ({ listsInputs = false }: Props) => (
  <ManageLayout
    side={
      <>
        <StatsSkeleton />
        <div className={sideStyles.card} aria-busy="true">
          {(listsInputs ? INPUT_CARDS : ACTIONS).map((action) => (
            <Skeleton key={action} shape="block" height={46} />
          ))}
        </div>
      </>
    }
    footer={
      listsInputs ? <Skeleton width={77} height={28} radius={6} /> : undefined
    }
  >
    <div className={styles.listHeader}>
      <Skeleton width={72} height={16} />
      {listsInputs ? (
        <div className={styles.toolbar}>
          <Skeleton width={97} height={32} radius={8} />
          <span className={styles.toolbarDivider} />
          {square}
          {square}
          <span className={styles.toolbarDivider} />
          {square}
          {square}
          {square}
        </div>
      ) : (
        <div className={styles.row}>
          <Skeleton width={28} height={28} radius={6} />
          <Skeleton width={28} height={28} radius={6} />
        </div>
      )}
    </div>
    <div className={styles.listRow}>
      <Skeleton width={14} height={14} radius={3} />
      <Skeleton width={32} height={8} />
      <Skeleton width={40} height={8} />
    </div>
    <ListRowsSkeleton />
  </ManageLayout>
);

export default ManageSkeleton;
