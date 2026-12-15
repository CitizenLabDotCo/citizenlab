import React, { ReactNode } from 'react';

import { TabList as AriaTabList } from 'react-aria-components';

import styles from './Tabs.module.css';
import '../tokens.css';

type Props = {
  // Tab elements.
  children: ReactNode;
  'aria-label'?: string;
  // Small: the labels in Small (12/20), as a side panel's comment tabs.
  size?: 'default' | 'small';
  // Controls at the end of the tab row, e.g. links to related pages. The row's
  // line then runs under them too.
  actions?: ReactNode;
};

const TabList = ({
  children,
  'aria-label': ariaLabel,
  size = 'default',
  actions,
}: Props) => {
  const list = (
    <AriaTabList
      className={
        size === 'small' ? `${styles.tabList} ${styles.small}` : styles.tabList
      }
      aria-label={ariaLabel}
    >
      {children}
    </AriaTabList>
  );

  if (!actions) return list;

  return (
    <div className={styles.tabBar}>
      {list}
      <div className={styles.tabActions}>{actions}</div>
    </div>
  );
};

export default TabList;
