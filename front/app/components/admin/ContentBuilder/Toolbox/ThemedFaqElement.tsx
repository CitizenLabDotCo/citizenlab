import React from 'react';

import DraggableElement from 'components/admin/ContentBuilder/Toolbox/DraggableElement';
import { newItemId } from 'components/admin/ContentBuilder/Widgets/_themed/props';
import useMessageMultiloc from 'components/admin/ContentBuilder/Widgets/_themed/useMessageMultiloc';
import ThemedFaq, {
  themedFaqTitle,
} from 'components/admin/ContentBuilder/Widgets/ThemedFaq';
import messages from 'components/admin/ContentBuilder/Widgets/ThemedFaq/messages';

import { useIntl } from 'utils/cl-intl';

const ThemedFaqElement = () => {
  const { formatMessage } = useIntl();
  const toMultiloc = useMessageMultiloc();
  if (!toMultiloc) return null;

  return (
    <DraggableElement
      id="e2e-draggable-themed-faq"
      component={
        <ThemedFaq
          eyebrowMultiloc={toMultiloc(messages.defaultEyebrow)}
          titleMultiloc={toMultiloc(messages.defaultTitle)}
          titleHighlightMultiloc={toMultiloc(messages.defaultTitleHighlight)}
          questions={[
            {
              id: newItemId(),
              questionMultiloc: toMultiloc(messages.defaultQuestion1),
              answerMultiloc: toMultiloc(messages.defaultAnswer1),
            },
            {
              id: newItemId(),
              questionMultiloc: toMultiloc(messages.defaultQuestion2),
              answerMultiloc: toMultiloc(messages.defaultAnswer2),
            },
            {
              id: newItemId(),
              questionMultiloc: toMultiloc(messages.defaultQuestion3),
              answerMultiloc: toMultiloc(messages.defaultAnswer3),
            },
            {
              id: newItemId(),
              questionMultiloc: toMultiloc(messages.defaultQuestion4),
              answerMultiloc: toMultiloc(messages.defaultAnswer4),
            },
          ]}
        />
      }
      icon="question-circle"
      label={formatMessage(themedFaqTitle)}
    />
  );
};

export default ThemedFaqElement;
