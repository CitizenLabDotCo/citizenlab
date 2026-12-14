import React, { ReactNode } from 'react';

import { TabList as AriaTabList } from 'react-aria-components';

import styles from './Tabs.module.css';
import '../tokens.css';

type Props = {
  // Tab elements.
  children: ReactNode;
  'aria-label'?: string;
  // Controls at the end of the tab row, e.g. links to related pages. The row's
  // line then runs under them too.
  actions?: ReactNode;
};

const TabList = ({ children, 'aria-label': ariaLabel, actions }: Props) => {
  const list = (
    <AriaTabList className={styles.tabList} aria-label={ariaLabel}>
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
