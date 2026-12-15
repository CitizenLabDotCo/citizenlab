import React, { ReactNode, useContext } from 'react';

import { Key, ToggleButton as AriaToggleButton } from 'react-aria-components';

import ShapeContext from '../ToggleButtonGroup/ShapeContext';

import styles from './ToggleButton.module.css';
import '../tokens.css';

type ToggleButtonProps = {
  children: ReactNode;
  // The item's key inside a ToggleButtonGroup.
  id: Key;
};

const ToggleButton = ({ children, id }: ToggleButtonProps) => {
  const shape = useContext(ShapeContext);

  return (
    <AriaToggleButton
      className={
        shape === 'square'
          ? `${styles.toggleButton} ${styles.square}`
          : styles.toggleButton
      }
      id={id}
    >
      {children}
    </AriaToggleButton>
  );
};

export default ToggleButton;
