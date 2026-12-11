import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';
import { useNode } from '@craftjs/core';

import { useIntl } from 'utils/cl-intl';

import ColorSchemeSetting from '../_themed/ColorSchemeSetting';
import themedMessages from '../_themed/messages';
import { newItemId } from '../_themed/props';
import ItemTextSetting from '../_themed/settings/ItemTextSetting';
import ListSetting from '../_themed/settings/ListSetting';
import PercentSetting from '../_themed/settings/PercentSetting';
import TextSetting from '../_themed/settings/TextSetting';

import { MAX_AMBITIONS, MIN_AMBITIONS, toAmbitions } from './ambitions';
import messages from './messages';
import { Ambition, ThemedCityAmbitionsProps } from './types';

const Settings = () => {
  const { formatMessage } = useIntl();
  // craft stores props as untyped JSON; toAmbitions keeps what can be drawn.
  const {
    id,
    actions: { setProp },
    ambitions,
  } = useNode((node) => ({
    ambitions: toAmbitions(node.data.props.ambitions),
  }));

  const save = (next: Ambition[]) =>
    setProp((props: ThemedCityAmbitionsProps) => {
      props.ambitions = next;
    });

  return (
    <Box display="flex" flexDirection="column" gap="24px" my="20px">
      <ColorSchemeSetting />
      <TextSetting
        prop="eyebrowMultiloc"
        label={formatMessage(themedMessages.eyebrow)}
      />
      <TextSetting
        prop="titleMultiloc"
        label={formatMessage(themedMessages.title)}
      />
      <TextSetting
        prop="titleHighlightMultiloc"
        label={formatMessage(themedMessages.titleHighlight)}
        hint={formatMessage(themedMessages.titleHighlightHint)}
      />
      <TextSetting
        prop="introMultiloc"
        label={formatMessage(messages.intro)}
        multiline
      />
      <ListSetting
        id={`ambitions-${id}-ambitions`}
        label={formatMessage(messages.ambitions)}
        items={ambitions}
        min={MIN_AMBITIONS}
        max={MAX_AMBITIONS}
        itemLabel={(index) =>
          formatMessage(messages.ambition, { number: index + 1 })
        }
        addLabel={formatMessage(messages.addAmbition)}
        newItem={(): Ambition => ({ id: newItemId(), progress: 0 })}
        onChange={save}
        renderItem={(ambition, update) => (
          <>
            <ItemTextSetting
              id={`ambitions-${id}-${ambition.id}-title`}
              label={formatMessage(messages.ambitionTitle)}
              value={ambition.titleMultiloc}
              onChange={(titleMultiloc) =>
                update({ ...ambition, titleMultiloc })
              }
            />
            <ItemTextSetting
              id={`ambitions-${id}-${ambition.id}-description`}
              label={formatMessage(messages.ambitionDescription)}
              value={ambition.descriptionMultiloc}
              onChange={(descriptionMultiloc) =>
                update({ ...ambition, descriptionMultiloc })
              }
              multiline
            />
            <ItemTextSetting
              id={`ambitions-${id}-${ambition.id}-status`}
              label={formatMessage(messages.ambitionStatus)}
              value={ambition.statusMultiloc}
              onChange={(statusMultiloc) =>
                update({ ...ambition, statusMultiloc })
              }
            />
            <PercentSetting
              id={`ambitions-${id}-${ambition.id}-progress`}
              label={formatMessage(messages.ambitionProgress)}
              value={ambition.progress}
              onChange={(progress) => update({ ...ambition, progress })}
            />
          </>
        )}
      />
      <TextSetting
        prop="footnoteMultiloc"
        label={formatMessage(themedMessages.footnote)}
      />
    </Box>
  );
};

export default Settings;
