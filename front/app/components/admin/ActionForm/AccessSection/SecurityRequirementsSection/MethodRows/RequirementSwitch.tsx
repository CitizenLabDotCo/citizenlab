// The redesigned back office's requirement row: a switch with an icon and a
// title, the description under it, then any controls that only apply while
// the requirement is on.

import React, { ReactNode, useId } from 'react';

import Icon, { IconName } from 'design-system/Icon';
import Switch from 'design-system/Switch';
import TooltipMark from 'design-system/Tooltip/TooltipMark';

import styles from './RequirementSwitch.module.css';
import 'design-system/tokens.css';

interface Props {
  icon: IconName;
  label: string;
  description: string;
  tooltip?: string;
  // Shown next to the label, e.g. to explain why the switch is disabled.
  statusLabel?: string;
  enabled: boolean;
  isDisabled?: boolean;
  children?: ReactNode;
  onChange: () => void;
}

const RequirementSwitch = ({
  icon,
  label,
  description,
  tooltip,
  statusLabel,
  enabled,
  isDisabled,
  children,
  onChange,
}: Props) => {
  const descriptionId = useId();

  return (
    <div className={styles.row}>
      <div className={styles.head}>
        <Switch
          size={26}
          isSelected={enabled}
          isDisabled={isDisabled}
          onChange={onChange}
          aria-describedby={descriptionId}
        >
          <span className={styles.title}>
            <Icon name={icon} className={styles.icon} />
            {label}
          </span>
        </Switch>
        {tooltip && <TooltipMark content={tooltip} />}
        {statusLabel && <span className={styles.status}>({statusLabel})</span>}
      </div>
      <div className={styles.body}>
        <p id={descriptionId} className={styles.description}>
          {description}
        </p>
        {children}
      </div>
    </div>
  );
};

export default RequirementSwitch;
