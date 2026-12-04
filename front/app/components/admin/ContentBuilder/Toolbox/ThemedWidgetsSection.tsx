import React from 'react';

import useFeatureFlag from 'hooks/useFeatureFlag';

import DraggableElement from 'components/admin/ContentBuilder/Toolbox/DraggableElement';
import Section from 'components/admin/ContentBuilder/Toolbox/Section';
import LibraryDivider from 'components/admin/ContentBuilder/Widgets/LibraryDivider';

import { useIntl } from 'utils/cl-intl';

// Shared by the four public builders' toolboxes. The blocks themselves render whether or not
// the feature is on; only adding new ones depends on it.
const LibraryBlocksSection = () => {
  const { formatMessage } = useIntl();
  const blockLibraryEnabled = useFeatureFlag({ name: 'block_library' });

  if (!blockLibraryEnabled) return null;

  return (
    <Section>
      <DraggableElement
        id="e2e-draggable-library-divider"
        component={<LibraryDivider />}
        icon="minus"
        label={formatMessage(LibraryDivider.craft.custom.title)}
      />
    </Section>
  );
};

export default LibraryBlocksSection;
