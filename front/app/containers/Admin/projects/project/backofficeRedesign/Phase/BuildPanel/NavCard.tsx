import React from 'react';

import PanelField from './PanelField';

interface Props {
  label: string;
  tooltip?: string;
  disabled?: boolean;
  disabledReason?: string;
  onClick: () => void;
}

const NavCard = ({
  label,
  tooltip,
  onClick,
  disabled,
  disabledReason,
}: Props) => (
  <PanelField
    label={label}
    labelTooltip={tooltip ? <>{tooltip}</> : undefined}
    button={{ icon: 'chevron-right', onClick, disabled, disabledReason }}
  />
);

export default NavCard;
