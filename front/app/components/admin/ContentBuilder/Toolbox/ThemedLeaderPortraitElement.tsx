import React from 'react';

import DraggableElement from 'components/admin/ContentBuilder/Toolbox/DraggableElement';
import useMessageMultiloc from 'components/admin/ContentBuilder/Widgets/_themed/useMessageMultiloc';
import ThemedLeaderPortrait, {
  themedLeaderPortraitTitle,
} from 'components/admin/ContentBuilder/Widgets/ThemedLeaderPortrait';
import messages from 'components/admin/ContentBuilder/Widgets/ThemedLeaderPortrait/messages';

import { useIntl } from 'utils/cl-intl';

// Prefilled with the design's sample text. No photo, as there is no default illustration,
// and no link, as an address cannot be guessed.
const ThemedLeaderPortraitElement = () => {
  const { formatMessage } = useIntl();
  const toMultiloc = useMessageMultiloc();
  if (!toMultiloc) return null;

  return (
    <DraggableElement
      id="e2e-draggable-themed-leader-portrait"
      component={
        <ThemedLeaderPortrait
          image={null}
          eyebrowMultiloc={toMultiloc(messages.defaultEyebrow)}
          quoteMultiloc={toMultiloc(messages.defaultQuote)}
          nameMultiloc={toMultiloc(messages.defaultName)}
          paragraphMultiloc={toMultiloc(messages.defaultParagraph)}
          linkLabelMultiloc={toMultiloc(messages.defaultLinkLabel)}
        />
      }
      icon="user-circle"
      label={formatMessage(themedLeaderPortraitTitle)}
    />
  );
};

export default ThemedLeaderPortraitElement;
