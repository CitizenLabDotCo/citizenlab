import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import { useIntl } from 'utils/cl-intl';

import ColorSchemeSetting from '../../_themed/ColorSchemeSetting';
import messages from '../messages';

import StatsSetting from './StatsSetting';
import TextSetting from './TextSetting';

const Settings = () => {
  const { formatMessage } = useIntl();

  return (
    <Box display="flex" flexDirection="column" gap="24px" my="20px">
      <ColorSchemeSetting />
      <TextSetting
        prop="eyebrowMultiloc"
        label={formatMessage(messages.eyebrow)}
      />
      <TextSetting prop="titleMultiloc" label={formatMessage(messages.title)} />
      <TextSetting
        prop="titleHighlightMultiloc"
        label={formatMessage(messages.titleHighlight)}
        hint={formatMessage(messages.titleHighlightHint2)}
      />
      <StatsSetting />
      <TextSetting
        prop="footnoteMultiloc"
        label={formatMessage(messages.footnote)}
      />
    </Box>
  );
};

export default Settings;
