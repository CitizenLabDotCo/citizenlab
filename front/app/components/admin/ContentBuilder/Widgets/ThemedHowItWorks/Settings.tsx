import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';
import { useNode } from '@craftjs/core';

import { useIntl } from 'utils/cl-intl';

import ColorSchemeSetting from '../_themed/ColorSchemeSetting';
import themedMessages from '../_themed/messages';
import ItemTextSetting from '../_themed/settings/ItemTextSetting';
import ListSetting from '../_themed/settings/ListSetting';
import TextSetting from '../_themed/settings/TextSetting';

import messages from './messages';
import { STEP_COUNT, toSteps } from './steps';
import { Step, ThemedHowItWorksProps } from './types';

const Settings = () => {
  const { formatMessage } = useIntl();
  // craft stores props as untyped JSON; toSteps keeps what can be drawn as steps.
  const {
    id,
    actions: { setProp },
    steps,
  } = useNode((node) => ({ steps: toSteps(node.data.props.steps) }));

  const save = (next: Step[]) =>
    setProp((props: ThemedHowItWorksProps) => {
      props.steps = next;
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
      <ListSetting
        id={`how-it-works-${id}-steps`}
        label={formatMessage(messages.steps)}
        items={steps}
        min={STEP_COUNT}
        max={STEP_COUNT}
        itemLabel={(index) =>
          formatMessage(messages.step, { number: index + 1 })
        }
        onChange={save}
        renderItem={(step, update) => (
          <>
            <ItemTextSetting
              id={`how-it-works-${id}-${step.id}-title`}
              label={formatMessage(messages.stepTitle)}
              value={step.titleMultiloc}
              onChange={(titleMultiloc) => update({ ...step, titleMultiloc })}
            />
            <ItemTextSetting
              id={`how-it-works-${id}-${step.id}-text`}
              label={formatMessage(messages.stepText)}
              value={step.textMultiloc}
              onChange={(textMultiloc) => update({ ...step, textMultiloc })}
              multiline
            />
          </>
        )}
      />
    </Box>
  );
};

export default Settings;
