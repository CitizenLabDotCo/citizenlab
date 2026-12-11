import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';
import { useNode } from '@craftjs/core';

import { useIntl } from 'utils/cl-intl';

import ColorSchemeSetting from '../_themed/ColorSchemeSetting';
import themedMessages from '../_themed/messages';
import { newItemId } from '../_themed/props';
import ItemTextSetting from '../_themed/settings/ItemTextSetting';
import { reportLinkErrors } from '../_themed/settings/linkErrors';
import LinkSetting from '../_themed/settings/LinkSetting';
import ListSetting from '../_themed/settings/ListSetting';
import TextSetting from '../_themed/settings/TextSetting';

import messages from './messages';
import { ThemedWaysToParticipateProps, Way } from './types';
import { MAX_WAYS, MIN_WAYS, toWays } from './ways';

const Settings = () => {
  const { formatMessage } = useIntl();
  // craft stores props as untyped JSON; toWays keeps what can be drawn as ways.
  const {
    id,
    actions: { setProp },
    ways,
  } = useNode((node) => ({ ways: toWays(node.data.props.ways) }));

  // A removed way takes its link's error with it.
  const save = (next: Way[]) => {
    setProp((props: ThemedWaysToParticipateProps) => {
      props.ways = next;
    });
    reportLinkErrors(
      id,
      next.map((way) => way.url)
    );
  };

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
      <ListSetting
        id={`ways-${id}-ways`}
        label={formatMessage(messages.ways)}
        items={ways}
        min={MIN_WAYS}
        max={MAX_WAYS}
        itemLabel={(index) =>
          formatMessage(messages.way, { number: index + 1 })
        }
        addLabel={formatMessage(messages.addWay)}
        newItem={(): Way => ({ id: newItemId() })}
        onChange={save}
        renderItem={(way, update) => (
          <>
            <ItemTextSetting
              id={`ways-${id}-${way.id}-title`}
              label={formatMessage(messages.wayTitle)}
              value={way.titleMultiloc}
              onChange={(titleMultiloc) => update({ ...way, titleMultiloc })}
            />
            <ItemTextSetting
              id={`ways-${id}-${way.id}-text`}
              label={formatMessage(messages.wayText)}
              value={way.textMultiloc}
              onChange={(textMultiloc) => update({ ...way, textMultiloc })}
            />
            <LinkSetting
              id={`ways-${id}-${way.id}-link`}
              url={way.url}
              onChange={(url) => update({ ...way, url })}
              onBlur={() =>
                reportLinkErrors(
                  id,
                  ways.map((other) => other.url)
                )
              }
            />
          </>
        )}
      />
    </Box>
  );
};

export default Settings;
