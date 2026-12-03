import React, { ReactNode } from 'react';

import { Key, Tabs as AriaTabs } from 'react-aria-components';

import VerticalTab from './VerticalTab';
import VerticalTabList from './VerticalTabList';
import VerticalTabPanel from './VerticalTabPanel';
import styles from './VerticalTabs.module.css';
import '../tokens.css';

export { VerticalTab, VerticalTabList, VerticalTabPanel };

type Props = {
  // A VerticalTabList followed by its VerticalTabPanels.
  children: ReactNode;
  className?: string;
  selectedKey: Key;
  onSelectionChange: (key: Key) => void;
};

const VerticalTabs = ({
  children,
  className,
  selectedKey,
  onSelectionChange,
}: Props) => (
  <AriaTabs
    orientation="vertical"
    className={`${styles.tabs} ${className ?? ''}`}
    selectedKey={selectedKey}
    onSelectionChange={onSelectionChange}
  >
    {children}
  </AriaTabs>
);

export default VerticalTabs;
