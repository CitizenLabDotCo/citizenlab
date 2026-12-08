import React, { useContext } from 'react';

import { Box, IconNames } from '@citizenlab/cl2-component-library';

import { IconName } from 'design-system/Icon';

import DesignSystemContext from '../../../DesignSystemContext';

import RecencyControl from './RecencyControl';
import RequirementSwitch from './RequirementSwitch';
import RequirementToggle from './RequirementToggle';

interface Props {
  icon: IconNames;
  // The library icon drawn in the redesigned back office.
  panelIcon: IconName;
  label: string;
  description: string;
  enabled: boolean;
  expiry: number | null;
  verb: 'Re-confirm' | 'Re-verify';
  onChange: (next: { enabled: boolean; expiry: number | null }) => void;
}

const MethodRow = ({
  icon,
  panelIcon,
  label,
  description,
  enabled,
  expiry,
  verb,
  onChange,
}: Props) => {
  const designSystem = useContext(DesignSystemContext);

  const recencyControl = enabled && (
    <RecencyControl
      expiry={expiry}
      verb={verb}
      onChange={(nextExpiry) => onChange({ enabled, expiry: nextExpiry })}
    />
  );

  if (designSystem) {
    return (
      <RequirementSwitch
        icon={panelIcon}
        label={label}
        description={description}
        enabled={enabled}
        onChange={() => onChange({ enabled: !enabled, expiry })}
      >
        {recencyControl}
      </RequirementSwitch>
    );
  }

  return (
    <Box py="12px">
      <RequirementToggle
        icon={icon}
        label={label}
        description={description}
        enabled={enabled}
        onChange={() => onChange({ enabled: !enabled, expiry })}
      />
      {enabled && (
        <Box ml="42px" mt="6px">
          {recencyControl}
        </Box>
      )}
    </Box>
  );
};

export default MethodRow;
