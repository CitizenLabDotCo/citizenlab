import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import { BUILDER_CONTENT_MAX_WIDTH } from 'components/admin/ContentBuilder/constants';
import { useIsInBuilderCanvas } from 'components/admin/ContentBuilder/context/BuilderCanvasContext';
import WidgetPlaceholder from 'components/admin/ContentBuilder/Widgets/WidgetPlaceholder';

import { FormattedMessage } from 'utils/cl-intl';

import messages from './messages';
import { getTemplate } from './templates';

interface Props {
  templateId?: string;
  fields?: Record<string, unknown>;
}

// Every public builder must resolve this widget: a saved layout naming a widget
// its builder does not know fails to load.
const LibraryBlock = ({ templateId }: Props) => {
  const isInBuilderCanvas = useIsInBuilderCanvas();
  const template = getTemplate(templateId);

  if (!template) {
    // An empty block is a bare dashed line in the builder, hard to find and remove.
    return isInBuilderCanvas ? (
      <Box maxWidth={BUILDER_CONTENT_MAX_WIDTH} margin="0 auto">
        <WidgetPlaceholder iconName="alert-circle" variant="error">
          <FormattedMessage {...messages.unknownTemplate} />
        </WidgetPlaceholder>
      </Box>
    ) : null;
  }

  const Template = template.component;
  return <Template />;
};

LibraryBlock.craft = {
  custom: {
    title: messages.libraryBlockTitle,
  },
};

export const libraryBlockTitle = messages.libraryBlockTitle;

export default LibraryBlock;
