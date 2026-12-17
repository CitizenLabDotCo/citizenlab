import React, { ReactNode } from 'react';

import { Header, MenuSection as AriaMenuSection } from 'react-aria-components';

import styles from './Menu.module.css';
import '../tokens.css';

type Props = {
  // Visible heading of the group; screen readers announce it with the group.
  title: string;
  // MenuItem and SubmenuTrigger.
  children: ReactNode;
};

// Groups menu items under a heading. Put a MenuSeparator between sections.
const MenuSection = ({ title, children }: Props) => (
  <AriaMenuSection className={styles.section}>
    <Header className={styles.sectionHeader}>{title}</Header>
    {children}
  </AriaMenuSection>
);

export default MenuSection;
