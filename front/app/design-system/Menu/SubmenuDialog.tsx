import React, { ReactNode, useContext } from 'react';

import { Dialog, Popover } from 'react-aria-components';

import surfaces from '../surfaces.module.css';

import styles from './Menu.module.css';
import MenuSideContext, { parentSidePlacement } from './MenuSideContext';
import '../tokens.css';

type SubmenuDialogProps = {
  'aria-label': string;
  // A few fields, such as a select and a number.
  children: ReactNode;
};

// The second child of a SubmenuTrigger when the submenu holds fields instead
// of items, e.g. "Number of reactions: Above 5" in a filter menu. It opens
// beside its item like a submenu, on the side its menu opened to.
const SubmenuDialog = ({
  'aria-label': ariaLabel,
  children,
}: SubmenuDialogProps) => {
  const parentSide = useContext(MenuSideContext);

  return (
    <Popover
      placement={parentSidePlacement(parentSide)}
      className={`${surfaces.dropdown} ${styles.popover} ${styles.width220}`}
    >
      <Dialog aria-label={ariaLabel} className={styles.dialog}>
        {children}
      </Dialog>
    </Popover>
  );
};

export default SubmenuDialog;
