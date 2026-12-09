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
};

const TabList = ({
  children,
  'aria-label': ariaLabel,
  size = 'default',
}: Props) => (
  <AriaTabList
    className={
      size === 'small' ? `${styles.tabList} ${styles.small}` : styles.tabList
    }
    aria-label={ariaLabel}
  >
    {children}
  </AriaTabList>
);

export default TabList;
