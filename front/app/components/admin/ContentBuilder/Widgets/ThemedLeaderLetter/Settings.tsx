import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';
import { useNode } from '@craftjs/core';

import { useIntl } from 'utils/cl-intl';

import ColorSchemeSetting from '../_themed/ColorSchemeSetting';
import themedMessages from '../_themed/messages';
import { toImage } from '../_themed/props';
import ImageSetting from '../_themed/settings/ImageSetting';
import TextSetting from '../_themed/settings/TextSetting';

import messages from './messages';
import { ThemedLeaderLetterProps } from './types';

const Settings = () => {
  const { formatMessage } = useIntl();
  // craft stores props as untyped JSON.
  const {
    id,
    actions: { setProp },
    image,
  } = useNode((node) => ({ image: toImage(node.data.props.image) }));

  return (
    <Box display="flex" flexDirection="column" gap="24px" my="20px">
      <ColorSchemeSetting />
      <ImageSetting
        id={`leader-letter-${id}-image`}
        image={image}
        onChange={(next) =>
          setProp((props: ThemedLeaderLetterProps) => {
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
        prop="letterMultiloc"
        label={formatMessage(messages.letter)}
        hint={formatMessage(messages.letterHint)}
        multiline
      />
      <TextSetting
        prop="secondParagraphMultiloc"
        label={formatMessage(messages.secondParagraph)}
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
    </Box>
  );
};

export default Settings;
