import React from 'react';

import DraggableElement from 'components/admin/ContentBuilder/Toolbox/DraggableElement';
import useMessageMultiloc from 'components/admin/ContentBuilder/Widgets/_themed/useMessageMultiloc';
import ThemedStoryOfTheMonth, {
  themedStoryOfTheMonthTitle,
} from 'components/admin/ContentBuilder/Widgets/ThemedStoryOfTheMonth';
import messages from 'components/admin/ContentBuilder/Widgets/ThemedStoryOfTheMonth/messages';

import { useIntl } from 'utils/cl-intl';

// Prefilled with the design's sample, but no link: an address cannot be guessed.
const ThemedStoryOfTheMonthElement = () => {
  const { formatMessage } = useIntl();
  const toMultiloc = useMessageMultiloc();
  if (!toMultiloc) return null;

  return (
    <DraggableElement
      id="e2e-draggable-themed-story-of-the-month"
      component={
        <ThemedStoryOfTheMonth
          eyebrowMultiloc={toMultiloc(messages.defaultEyebrow)}
          quoteMultiloc={toMultiloc(messages.defaultQuote)}
          whoMultiloc={toMultiloc(messages.defaultWho)}
          changeLabelMultiloc={toMultiloc(messages.defaultChangeLabel)}
          changeMultiloc={toMultiloc(messages.defaultChange)}
          linkLabelMultiloc={toMultiloc(messages.defaultLinkLabel)}
        />
      }
      icon="chat-bubble"
      label={formatMessage(themedStoryOfTheMonthTitle)}
    />
  );
};

export default ThemedStoryOfTheMonthElement;
