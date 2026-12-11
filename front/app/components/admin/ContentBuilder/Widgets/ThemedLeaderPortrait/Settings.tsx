import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';
import { useNode } from '@craftjs/core';

import { useIntl } from 'utils/cl-intl';

import ColorSchemeSetting from '../_themed/ColorSchemeSetting';
import themedMessages from '../_themed/messages';
import { optionalString, toImage } from '../_themed/props';
import ImageSetting from '../_themed/settings/ImageSetting';
import { reportLinkErrors } from '../_themed/settings/linkErrors';
import LinkSetting from '../_themed/settings/LinkSetting';
import TextSetting from '../_themed/settings/TextSetting';

import messages from './messages';
import { ThemedLeaderPortraitProps } from './types';

const Settings = () => {
  const { formatMessage } = useIntl();
  // craft stores props as untyped JSON.
  const {
    id,
    actions: { setProp },
    image,
    linkUrl,
  } = useNode((node) => ({
    image: toImage(node.data.props.image),
    linkUrl: optionalString(node.data.props.linkUrl),
  }));

  return (
    <Box display="flex" flexDirection="column" gap="24px" my="20px">
      <ColorSchemeSetting />
      <ImageSetting
        id={`leader-portrait-${id}-image`}
        image={image}
        onChange={(next) =>
          setProp((props: ThemedLeaderPortraitProps) => {
            props.image = next;
          })
        }
      />
      <TextSetting
        prop="alt"
        label={formatMessage(themedMessages.imageAlt)}
        hint={formatMessage(themedMessages.imageAltHint)}
      />
      <TextSetting
        prop="captionMultiloc"
        label={formatMessage(themedMessages.caption)}
      />
      <TextSetting
        prop="eyebrowMultiloc"
        label={formatMessage(themedMessages.eyebrow)}
      />
      <TextSetting
        prop="quoteMultiloc"
        label={formatMessage(messages.quote)}
        multiline
      />
      <TextSetting
        prop="nameMultiloc"
        label={formatMessage(themedMessages.name)}
      />
      <TextSetting
        prop="roleMultiloc"
        label={formatMessage(themedMessages.role)}
      />
      <TextSetting
        prop="paragraphMultiloc"
        label={formatMessage(messages.paragraph)}
        multiline
      />
      <TextSetting
        prop="linkLabelMultiloc"
        label={formatMessage(themedMessages.linkLabel)}
        hint={formatMessage(themedMessages.linkHint)}
      />
      <LinkSetting
        id={`leader-portrait-${id}-link`}
        url={linkUrl}
        onChange={(url) =>
          setProp((props: ThemedLeaderPortraitProps) => {
            props.linkUrl = url;
          })
        }
        onBlur={() => reportLinkErrors(id, [linkUrl])}
      />
    </Box>
  );
};

export default Settings;
