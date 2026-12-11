import React from 'react';

import DraggableElement from 'components/admin/ContentBuilder/Toolbox/DraggableElement';
import { newItemId } from 'components/admin/ContentBuilder/Widgets/_themed/props';
import useMessageMultiloc from 'components/admin/ContentBuilder/Widgets/_themed/useMessageMultiloc';
import ThemedYouSaidWeDid, {
  themedYouSaidWeDidTitle,
} from 'components/admin/ContentBuilder/Widgets/ThemedYouSaidWeDid';
import messages from 'components/admin/ContentBuilder/Widgets/ThemedYouSaidWeDid/messages';

import { useIntl } from 'utils/cl-intl';

const ThemedYouSaidWeDidElement = () => {
  const { formatMessage } = useIntl();
  const toMultiloc = useMessageMultiloc();
  if (!toMultiloc) return null;

  return (
    <DraggableElement
      id="e2e-draggable-themed-you-said-we-did"
      component={
        <ThemedYouSaidWeDid
          titleMultiloc={toMultiloc(messages.defaultTitle)}
          titleHighlightMultiloc={toMultiloc(messages.defaultTitleHighlight)}
          responseLabelMultiloc={toMultiloc(messages.defaultResponseLabel)}
          pairs={[
            {
              id: newItemId(),
              quoteMultiloc: toMultiloc(messages.defaultQuote1),
              whoMultiloc: toMultiloc(messages.defaultWho1),
              responseMultiloc: toMultiloc(messages.defaultResponse1),
            },
            {
              id: newItemId(),
              quoteMultiloc: toMultiloc(messages.defaultQuote2),
              whoMultiloc: toMultiloc(messages.defaultWho2),
              responseMultiloc: toMultiloc(messages.defaultResponse2),
            },
            {
              id: newItemId(),
              quoteMultiloc: toMultiloc(messages.defaultQuote3),
              whoMultiloc: toMultiloc(messages.defaultWho3),
              responseMultiloc: toMultiloc(messages.defaultResponse3),
            },
          ]}
        />
      }
      icon="check-circle"
      label={formatMessage(themedYouSaidWeDidTitle)}
    />
  );
};

export default ThemedYouSaidWeDidElement;
