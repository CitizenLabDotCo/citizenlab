import React, { ReactNode, useContext } from 'react';

import { Switch as AriaSwitch } from 'react-aria-components';

import { InCardContext } from '../Field';

import styles from './Switch.module.css';
import SwitchTrack from './SwitchTrack';
import '../tokens.css';

type LabelProps =
  | { children: ReactNode; 'aria-label'?: string }
  // Show label off: the switch needs an aria-label.
  | { children?: undefined; 'aria-label': string };

type SwitchProps = LabelProps & {
  // 26 in the back office (Figma Forms/Switch). 28 is the popover switch
  // row's size.
  size: 28 | 26;
  isSelected?: boolean;
  onChange?: (isSelected: boolean) => void;
  isDisabled?: boolean;
  id?: string;
  labelAlign?: 'center' | 'top';
  'aria-describedby'?: string;
};

const Switch = ({
  children,
  size,
  isSelected,
  onChange,
  isDisabled,
  id,
  labelAlign = 'center',
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedBy,
}: SwitchProps) => {
  // Figma Forms/Switch row: the label is 12/16 inside a card, 13/20 elsewhere.
  const inCard = useContext(InCardContext);

  return (
    <AriaSwitch
      className={`${styles.switch} ${inCard ? styles.inCard : styles.regular} ${
        labelAlign === 'top' ? styles.top : ''
      }`}
      isSelected={isSelected}
      onChange={onChange}
      isDisabled={isDisabled}
      id={id}
      aria-label={ariaLabel}
      aria-describedby={ariaDescribedBy}
    >
      {({ isSelected, isFocusVisible }) => (
        <>
          <SwitchTrack
            size={size}
            isSelected={isSelected}
            isFocusVisible={isFocusVisible}
          />
          {children}
        </>
      )}
    </AriaSwitch>
  );
};

export { SwitchTrack };
export type { SwitchTone } from './SwitchTrack';

export default Switch;
