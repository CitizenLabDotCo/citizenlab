import React from 'react';

import {
  Box,
  colors,
  stylingConsts,
  Text,
} from '@citizenlab/cl2-component-library';

import InputMultilocWithLocaleSwitcher from 'components/UI/InputMultilocWithLocaleSwitcher';

import { useIntl } from 'utils/cl-intl';

import { FIGURE_LABELS } from '../figures';
import messages from '../messages';
import { Stat } from '../types';

interface Props {
  stat: Stat;
  onChange: (stat: Stat) => void;
}

// The texts of one ticked figure. The figure itself comes from the platform.
const StatSetting = ({ stat, onChange }: Props) => {
  const { formatMessage } = useIntl();

  return (
    <Box
      display="flex"
      flexDirection="column"
      gap="12px"
      p="16px"
      border={`1px solid ${colors.divider}`}
      borderRadius={stylingConsts.borderRadius}
    >
      <Text m="0" fontWeight="bold">
        {formatMessage(FIGURE_LABELS[stat.figure])}
      </Text>
      <InputMultilocWithLocaleSwitcher
        id={`impact-stats-${stat.figure}-label`}
        type="text"
        label={formatMessage(messages.label)}
        valueMultiloc={stat.labelMultiloc}
        onChange={(labelMultiloc) => onChange({ ...stat, labelMultiloc })}
      />
      <InputMultilocWithLocaleSwitcher
        id={`impact-stats-${stat.figure}-subline`}
        type="text"
        label={formatMessage(messages.subline)}
        valueMultiloc={stat.sublineMultiloc}
        onChange={(sublineMultiloc) => onChange({ ...stat, sublineMultiloc })}
      />
    </Box>
  );
};

export default StatSetting;
