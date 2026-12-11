import React from 'react';

import { Box, IconTooltip, Label } from '@citizenlab/cl2-component-library';
import { useNode } from '@craftjs/core';

import ProjectFilter from 'components/UI/ProjectFilter';

import { useIntl } from 'utils/cl-intl';

import ColorSchemeSetting from '../_themed/ColorSchemeSetting';
import { optionalString } from '../_themed/props';
import TextSetting from '../_themed/settings/TextSetting';

import messages from './messages';
import { ThemedClosingSoonProps } from './types';

const Settings = () => {
  const { formatMessage } = useIntl();
  // craft stores props as untyped JSON.
  const {
    id,
    actions: { setProp },
    projectId,
  } = useNode((node) => ({
    projectId: optionalString(node.data.props.projectId),
  }));
  const inputId = `closing-soon-${id}-project`;

  return (
    <Box display="flex" flexDirection="column" gap="24px" my="20px">
      <ColorSchemeSetting />
      <Box>
        <Label htmlFor={inputId}>
          {formatMessage(messages.project)}
          <IconTooltip content={formatMessage(messages.projectHint)} />
        </Label>
        <ProjectFilter
          inputId={inputId}
          hideLabel
          selectedProjectId={projectId}
          placeholder={formatMessage(messages.soonestClosing)}
          onProjectFilter={({ value }) =>
            setProp((props: ThemedClosingSoonProps) => {
              props.projectId = value || undefined;
            })
          }
        />
      </Box>
      <TextSetting prop="labelMultiloc" label={formatMessage(messages.label)} />
      <TextSetting
        prop="textMultiloc"
        label={formatMessage(messages.text)}
        multiline
      />
      <TextSetting
        prop="buttonLabelMultiloc"
        label={formatMessage(messages.buttonLabel)}
        hint={formatMessage(messages.buttonLabelHint)}
      />
    </Box>
  );
};

export default Settings;
