import React, { ReactNode } from 'react';

import { Key } from 'react-aria-components';

import { TabPanel } from '../Tabs';

import styles from './VerticalTabs.module.css';
import '../tokens.css';

type Props = {
  id: Key;
  children: ReactNode;
};

// The column beside the tabs. It scrolls on its own, and its bottom edge
// fades so text never runs straight into a line below it.
const VerticalTabPanel = ({ id, children }: Props) => (
  <TabPanel id={id} className={styles.panel}>
    {children}
  </TabPanel>
);

export default VerticalTabPanel;
