import React from 'react';

import DraggableElement from 'components/admin/ContentBuilder/Toolbox/DraggableElement';
import { newItemId } from 'components/admin/ContentBuilder/Widgets/_themed/props';
import useMessageMultiloc from 'components/admin/ContentBuilder/Widgets/_themed/useMessageMultiloc';
import ThemedWaysToParticipate, {
  themedWaysToParticipateTitle,
} from 'components/admin/ContentBuilder/Widgets/ThemedWaysToParticipate';
import messages from 'components/admin/ContentBuilder/Widgets/ThemedWaysToParticipate/messages';

import { useIntl } from 'utils/cl-intl';

// Prefilled with the design's sample, but no links: an address cannot be guessed.
const ThemedWaysToParticipateElement = () => {
  const { formatMessage } = useIntl();
  const toMultiloc = useMessageMultiloc();
  if (!toMultiloc) return null;

  return (
    <DraggableElement
      id="e2e-draggable-themed-ways-to-participate"
      component={
        <ThemedWaysToParticipate
          eyebrowMultiloc={toMultiloc(messages.defaultEyebrow)}
          titleMultiloc={toMultiloc(messages.defaultTitle)}
          titleHighlightMultiloc={toMultiloc(messages.defaultTitleHighlight)}
          ways={[
            {
              id: newItemId(),
              titleMultiloc: toMultiloc(messages.defaultWayTitle1),
              textMultiloc: toMultiloc(messages.defaultWayText1),
            },
            {
              id: newItemId(),
              titleMultiloc: toMultiloc(messages.defaultWayTitle2),
              textMultiloc: toMultiloc(messages.defaultWayText2),
            },
            {
              id: newItemId(),
              titleMultiloc: toMultiloc(messages.defaultWayTitle3),
              textMultiloc: toMultiloc(messages.defaultWayText3),
            },
          ]}
        />
      }
      icon="arrow-right"
      label={formatMessage(themedWaysToParticipateTitle)}
    />
  );
};

export default ThemedWaysToParticipateElement;
