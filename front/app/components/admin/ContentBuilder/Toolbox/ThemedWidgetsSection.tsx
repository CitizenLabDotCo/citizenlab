import React from 'react';

import useFeatureFlag from 'hooks/useFeatureFlag';

import DraggableElement from 'components/admin/ContentBuilder/Toolbox/DraggableElement';
import Section from 'components/admin/ContentBuilder/Toolbox/Section';
import ThemedDivider from 'components/admin/ContentBuilder/Widgets/ThemedDivider';

import { useIntl } from 'utils/cl-intl';

// Shared by the four public builders' toolboxes. The widgets themselves render whether or not
// the feature is on; only adding new ones depends on it.
const ThemedWidgetsSection = () => {
  const { formatMessage } = useIntl();
  const themedWidgetsEnabled = useFeatureFlag({ name: 'themed_widgets' });

  if (!themedWidgetsEnabled) return null;

  return (
    <Section>
      <DraggableElement
        id="e2e-draggable-themed-divider"
        component={<ThemedDivider />}
        icon="minus"
        label={formatMessage(ThemedDivider.craft.custom.title)}
      />
    </Section>
  );
};

export default ThemedWidgetsSection;
