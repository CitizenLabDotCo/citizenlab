import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';
import { useNode } from '@craftjs/core';

import { useIntl } from 'utils/cl-intl';

import ColorSchemeSetting from '../_themed/ColorSchemeSetting';
import themedMessages from '../_themed/messages';
import { newItemId } from '../_themed/props';
import ItemTextSetting from '../_themed/settings/ItemTextSetting';
import ListSetting from '../_themed/settings/ListSetting';
import TextSetting from '../_themed/settings/TextSetting';

import messages from './messages';
import { MAX_PAIRS, MIN_PAIRS, toPairs } from './pairs';
import { Pair, ThemedYouSaidWeDidProps } from './types';

const Settings = () => {
  const { formatMessage } = useIntl();
  // craft stores props as untyped JSON; toPairs keeps what can be drawn as pairs.
  const {
    id,
    actions: { setProp },
    pairs,
  } = useNode((node) => ({ pairs: toPairs(node.data.props.pairs) }));

  const save = (next: Pair[]) =>
    setProp((props: ThemedYouSaidWeDidProps) => {
      props.pairs = next;
    });

  return (
    <Box display="flex" flexDirection="column" gap="24px" my="20px">
      <ColorSchemeSetting />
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
        prop="responseLabelMultiloc"
        label={formatMessage(messages.responseLabel)}
      />
      <ListSetting
        id={`you-said-${id}-pairs`}
        label={formatMessage(messages.pairs)}
        items={pairs}
        min={MIN_PAIRS}
        max={MAX_PAIRS}
        itemLabel={(index) =>
          formatMessage(messages.pair, { number: index + 1 })
        }
        addLabel={formatMessage(messages.addPair)}
        newItem={(): Pair => ({ id: newItemId() })}
        onChange={save}
        renderItem={(pair, update) => (
          <>
            <ItemTextSetting
              id={`you-said-${id}-${pair.id}-quote`}
              label={formatMessage(messages.quote)}
              value={pair.quoteMultiloc}
              onChange={(quoteMultiloc) => update({ ...pair, quoteMultiloc })}
            />
            <ItemTextSetting
              id={`you-said-${id}-${pair.id}-who`}
              label={formatMessage(messages.who)}
              value={pair.whoMultiloc}
              onChange={(whoMultiloc) => update({ ...pair, whoMultiloc })}
            />
            <ItemTextSetting
              id={`you-said-${id}-${pair.id}-response`}
              label={formatMessage(messages.response)}
              value={pair.responseMultiloc}
              onChange={(responseMultiloc) =>
                update({ ...pair, responseMultiloc })
              }
            />
          </>
        )}
      />
    </Box>
  );
};

export default Settings;
