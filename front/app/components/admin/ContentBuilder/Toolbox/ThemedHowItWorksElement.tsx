import React from 'react';

import DraggableElement from 'components/admin/ContentBuilder/Toolbox/DraggableElement';
import { newItemId } from 'components/admin/ContentBuilder/Widgets/_themed/props';
import useMessageMultiloc from 'components/admin/ContentBuilder/Widgets/_themed/useMessageMultiloc';
import ThemedHowItWorks, {
  themedHowItWorksTitle,
} from 'components/admin/ContentBuilder/Widgets/ThemedHowItWorks';
import messages from 'components/admin/ContentBuilder/Widgets/ThemedHowItWorks/messages';

import { useIntl } from 'utils/cl-intl';

const ThemedHowItWorksElement = () => {
  const { formatMessage } = useIntl();
  const toMultiloc = useMessageMultiloc();
  if (!toMultiloc) return null;

  return (
    <DraggableElement
      id="e2e-draggable-themed-how-it-works"
      component={
        <ThemedHowItWorks
          eyebrowMultiloc={toMultiloc(messages.defaultEyebrow)}
          titleMultiloc={toMultiloc(messages.defaultTitle)}
          titleHighlightMultiloc={toMultiloc(messages.defaultTitleHighlight)}
          steps={[
            {
              id: newItemId(),
              titleMultiloc: toMultiloc(messages.defaultStepTitle1),
              textMultiloc: toMultiloc(messages.defaultStepText1),
            },
            {
              id: newItemId(),
              titleMultiloc: toMultiloc(messages.defaultStepTitle2),
              textMultiloc: toMultiloc(messages.defaultStepText2),
            },
            {
              id: newItemId(),
              titleMultiloc: toMultiloc(messages.defaultStepTitle3),
              textMultiloc: toMultiloc(messages.defaultStepText3),
            },
          ]}
        />
      }
      icon="list"
      label={formatMessage(themedHowItWorksTitle)}
    />
  );
};

export default ThemedHowItWorksElement;
