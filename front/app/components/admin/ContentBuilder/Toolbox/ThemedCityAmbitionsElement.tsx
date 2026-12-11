import React from 'react';

import DraggableElement from 'components/admin/ContentBuilder/Toolbox/DraggableElement';
import { newItemId } from 'components/admin/ContentBuilder/Widgets/_themed/props';
import useMessageMultiloc from 'components/admin/ContentBuilder/Widgets/_themed/useMessageMultiloc';
import ThemedCityAmbitions, {
  themedCityAmbitionsTitle,
} from 'components/admin/ContentBuilder/Widgets/ThemedCityAmbitions';
import messages from 'components/admin/ContentBuilder/Widgets/ThemedCityAmbitions/messages';

import { useIntl } from 'utils/cl-intl';

const ThemedCityAmbitionsElement = () => {
  const { formatMessage } = useIntl();
  const toMultiloc = useMessageMultiloc();
  if (!toMultiloc) return null;

  return (
    <DraggableElement
      id="e2e-draggable-themed-city-ambitions"
      component={
        <ThemedCityAmbitions
          eyebrowMultiloc={toMultiloc(messages.defaultEyebrow)}
          titleMultiloc={toMultiloc(messages.defaultTitle)}
          titleHighlightMultiloc={toMultiloc(messages.defaultTitleHighlight)}
          introMultiloc={toMultiloc(messages.defaultIntro)}
          footnoteMultiloc={toMultiloc(messages.defaultFootnote)}
          ambitions={[
            {
              id: newItemId(),
              titleMultiloc: toMultiloc(messages.defaultAmbitionTitle1),
              descriptionMultiloc: toMultiloc(
                messages.defaultAmbitionDescription1
              ),
              statusMultiloc: toMultiloc(messages.defaultStatusOnTrack),
              progress: 48,
            },
            {
              id: newItemId(),
              titleMultiloc: toMultiloc(messages.defaultAmbitionTitle2),
              descriptionMultiloc: toMultiloc(
                messages.defaultAmbitionDescription2
              ),
              statusMultiloc: toMultiloc(messages.defaultStatusInProgress),
              progress: 35,
            },
            {
              id: newItemId(),
              titleMultiloc: toMultiloc(messages.defaultAmbitionTitle3),
              descriptionMultiloc: toMultiloc(
                messages.defaultAmbitionDescription3
              ),
              statusMultiloc: toMultiloc(messages.defaultStatusEarlyDays),
              progress: 20,
            },
          ]}
        />
      }
      icon="flag"
      label={formatMessage(themedCityAmbitionsTitle)}
    />
  );
};

export default ThemedCityAmbitionsElement;
