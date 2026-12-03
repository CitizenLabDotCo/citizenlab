import React from 'react';

import useFeatureFlag from 'hooks/useFeatureFlag';

import DraggableElement from 'components/admin/ContentBuilder/Toolbox/DraggableElement';
import Section from 'components/admin/ContentBuilder/Toolbox/Section';
import LibraryBlock from 'components/admin/ContentBuilder/Widgets/LibraryBlock';
import { LIBRARY_TEMPLATES } from 'components/admin/ContentBuilder/Widgets/LibraryBlock/templates';

import { useIntl } from 'utils/cl-intl';

// Shared by the four public builders' toolboxes. The blocks themselves render whether or not
// the feature is on; only adding new ones depends on it.
const LibraryBlocksSection = () => {
  const { formatMessage } = useIntl();
  const blockLibraryEnabled = useFeatureFlag({ name: 'block_library' });

  if (!blockLibraryEnabled) return null;

  return (
    <Section>
      {LIBRARY_TEMPLATES.map(({ id, title, icon }) => (
        <DraggableElement
          key={id}
          id={`e2e-draggable-library-${id}`}
          component={<LibraryBlock templateId={id} />}
          icon={icon}
          label={formatMessage(title)}
        />
      ))}
    </Section>
  );
};

export default LibraryBlocksSection;
