import React, { ReactNode, useId, useRef } from 'react';

import { Switch as AriaSwitch } from 'react-aria-components';

import ReasonTooltip from '../disabledReason/ReasonTooltip';
import useAriaDisabledInput from '../disabledReason/useAriaDisabledInput';
import Icon, { IconName } from '../Icon';
import { SwitchTrack, SwitchTone } from '../Switch';

import styles from './SwitchRow.module.css';
import '../tokens.css';

type PopoverSwitchRowProps = {
  children: ReactNode;
  // A line under the label, e.g. who an email goes to.
  description?: ReactNode;
  isSelected?: boolean;
  onChange?: (isSelected: boolean) => void;
  // Looks disabled but stays focusable so the tooltip can say why; it can't be toggled.
  disabledReason?: ReactNode;
  // Before the label, on its first line.
  icon?: IconName;
  tone?: SwitchTone;
};

// A label and a switch in one row, for a Popover + Dialog that holds other controls too.
const PopoverSwitchRow = ({
  children,
  description,
  isSelected,
  onChange,
  disabledReason,
  icon,
  tone,
}: PopoverSwitchRowProps) => {
  const hasReason = !!disabledReason;
  const reasonId = useId();
  const rowRef = useRef<HTMLLabelElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  useAriaDisabledInput(inputRef, hasReason);

  return (
    <AriaSwitch
      ref={rowRef}
      inputRef={inputRef}
      className={[
        styles.row,
        description ? styles.described : undefined,
        hasReason ? styles.withReason : undefined,
        icon ? styles.withIcon : undefined,
      ]
        .filter(Boolean)
        .join(' ')}
      isSelected={isSelected}
      onChange={onChange}
      // Read-only keeps the row focusable and hoverable but ignores toggling.
      isReadOnly={hasReason}
      aria-describedby={hasReason ? reasonId : undefined}
    >
      {({ isSelected, isHovered, isFocusVisible }) => (
        <>
          {icon && <Icon name={icon} className={styles.icon} />}
          {description ? (
            <span className={styles.text}>
              <span>{children}</span>
              <span className={styles.description}>{description}</span>
            </span>
          ) : (
            <span className={styles.label}>{children}</span>
          )}
          <SwitchTrack
            size={28}
            isSelected={isSelected}
            isDisabled={hasReason}
            tone={tone}
          />
          {hasReason && (
            <>
              <span id={reasonId} hidden>
                {disabledReason}
              </span>
              <ReasonTooltip
                content={disabledReason}
                triggerRef={rowRef}
                isHovered={isHovered}
                isFocusVisible={isFocusVisible}
              />
            </>
          )}
        </>
      )}
    </AriaSwitch>
  );
};

export default PopoverSwitchRow;
