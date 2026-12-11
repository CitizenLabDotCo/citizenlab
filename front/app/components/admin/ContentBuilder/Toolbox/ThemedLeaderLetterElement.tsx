import React from 'react';

import DraggableElement from 'components/admin/ContentBuilder/Toolbox/DraggableElement';
import useMessageMultiloc from 'components/admin/ContentBuilder/Widgets/_themed/useMessageMultiloc';
import ThemedLeaderLetter, {
  themedLeaderLetterTitle,
} from 'components/admin/ContentBuilder/Widgets/ThemedLeaderLetter';
import messages from 'components/admin/ContentBuilder/Widgets/ThemedLeaderLetter/messages';

import { useIntl } from 'utils/cl-intl';

// Prefilled with the design's sample text. No photo: there is no default illustration.
const ThemedLeaderLetterElement = () => {
  const { formatMessage } = useIntl();
  const toMultiloc = useMessageMultiloc();
  if (!toMultiloc) return null;

  return (
    <DraggableElement
      id="e2e-draggable-themed-leader-letter"
      component={
        <ThemedLeaderLetter
          image={null}
          eyebrowMultiloc={toMultiloc(messages.defaultEyebrow)}
          letterMultiloc={toMultiloc(messages.defaultLetter)}
          secondParagraphMultiloc={toMultiloc(messages.defaultSecondParagraph)}
          nameMultiloc={toMultiloc(messages.defaultName)}
        />
      }
      icon="email"
      label={formatMessage(themedLeaderLetterTitle)}
    />
  );
};

export default ThemedLeaderLetterElement;
