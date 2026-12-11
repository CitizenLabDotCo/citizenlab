import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';
import { useNode } from '@craftjs/core';

import { useIntl } from 'utils/cl-intl';

import ColorSchemeSetting from '../_themed/ColorSchemeSetting';
import themedMessages from '../_themed/messages';
import { optionalString } from '../_themed/props';
import { reportLinkErrors } from '../_themed/settings/linkErrors';
import LinkSetting from '../_themed/settings/LinkSetting';
import TextSetting from '../_themed/settings/TextSetting';

import messages from './messages';
import { ThemedStoryOfTheMonthProps } from './types';

const Settings = () => {
  const { formatMessage } = useIntl();
  // craft stores props as untyped JSON.
  const {
    id,
    actions: { setProp },
    linkUrl,
  } = useNode((node) => ({ linkUrl: optionalString(node.data.props.linkUrl) }));

  return (
    <Box display="flex" flexDirection="column" gap="24px" my="20px">
      <ColorSchemeSetting />
      <TextSetting
        prop="eyebrowMultiloc"
        label={formatMessage(themedMessages.eyebrow)}
      />
      <TextSetting
        prop="quoteMultiloc"
        label={formatMessage(messages.quote)}
        multiline
      />
      <TextSetting prop="whoMultiloc" label={formatMessage(messages.who)} />
      <TextSetting
        prop="changeLabelMultiloc"
        label={formatMessage(messages.changeLabel)}
      />
      <TextSetting
        prop="changeMultiloc"
        label={formatMessage(messages.change)}
        multiline
      />
      <TextSetting
        prop="linkLabelMultiloc"
        label={formatMessage(themedMessages.linkLabel)}
        hint={formatMessage(themedMessages.linkHint)}
      />
      <LinkSetting
        id={`story-${id}-link`}
        url={linkUrl}
        onChange={(url) =>
          setProp((props: ThemedStoryOfTheMonthProps) => {
            props.linkUrl = url;
          })
        }
        onBlur={() => reportLinkErrors(id, [linkUrl])}
      />
    </Box>
  );
};

export default Settings;
