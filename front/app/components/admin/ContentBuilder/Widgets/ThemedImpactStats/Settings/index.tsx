import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';
import { useNode } from '@craftjs/core';

import useWidgetPageScope from 'components/admin/ContentBuilder/useWidgetPageScope';

import { useIntl } from 'utils/cl-intl';

import ColorSchemeSetting from '../../_themed/ColorSchemeSetting';
import messages from '../messages';
import { ThemedImpactStatsProps } from '../types';

import ScopeSetting from './ScopeSetting';
import StatsSetting from './StatsSetting';
import TextSetting from './TextSetting';

const Settings = () => {
  const { formatMessage } = useIntl();
  const pageScope = useWidgetPageScope();
  // craft stores props as untyped JSON. These settings and the MCP server write them, and the
  // back end checks the scopeType the MCP server writes.
  const { scopeType } = useNode((node) => ({
    scopeType:
      (node.data.props as ThemedImpactStatsProps).scopeType ?? 'platform',
  }));

  // A project's or folder's own page counts that project or folder, whatever is stored.
  const countedScope =
    pageScope.type === 'project' || pageScope.type === 'folder'
      ? pageScope.type
      : scopeType;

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
        hint={formatMessage(messages.titleHighlightHint)}
      />
      <ScopeSetting />
      <StatsSetting scopeType={countedScope} />
      <TextSetting
        prop="footnoteMultiloc"
        label={formatMessage(messages.footnote)}
      />
    </Box>
  );
};

export default Settings;
