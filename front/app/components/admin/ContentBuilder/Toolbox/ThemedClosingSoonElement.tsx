import React from 'react';

import DraggableElement from 'components/admin/ContentBuilder/Toolbox/DraggableElement';
import useMessageMultiloc from 'components/admin/ContentBuilder/Widgets/_themed/useMessageMultiloc';
import ThemedClosingSoon, {
  themedClosingSoonTitle,
} from 'components/admin/ContentBuilder/Widgets/ThemedClosingSoon';
import messages from 'components/admin/ContentBuilder/Widgets/ThemedClosingSoon/messages';

import { useIntl } from 'utils/cl-intl';

// Shows the soonest closing open project until one is picked.
const ThemedClosingSoonElement = () => {
  const { formatMessage } = useIntl();
  const toMultiloc = useMessageMultiloc();
  if (!toMultiloc) return null;

  return (
    <DraggableElement
      id="e2e-draggable-themed-closing-soon"
      component={
        <ThemedClosingSoon labelMultiloc={toMultiloc(messages.defaultLabel)} />
      }
      icon="clock"
      label={formatMessage(themedClosingSoonTitle)}
    />
  );
};

export default ThemedClosingSoonElement;
