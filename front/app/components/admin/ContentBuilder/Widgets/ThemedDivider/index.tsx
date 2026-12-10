import React, { ComponentType } from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import useWidgetTheme, { WidgetTheme } from 'hooks/useWidgetTheme';

import { BUILDER_CONTENT_MAX_WIDTH } from 'components/admin/ContentBuilder/constants';
import useCraftComponentDefaultPadding from 'components/admin/ContentBuilder/useCraftComponentDefaultPadding';

import Calm from './Calm';
import Civic from './Civic';
import Friendly from './Friendly';
import messages from './messages';

const LAYOUTS: Record<WidgetTheme, ComponentType> = {
  friendly: Friendly,
  calm: Calm,
  civic: Civic,
};

// Every public builder must resolve this widget: a saved layout naming a widget
// its builder does not know fails to load.
const ThemedDivider = () => {
  const widgetTheme = useWidgetTheme();
  const padding = useCraftComponentDefaultPadding();
  const Layout = LAYOUTS[widgetTheme];

  // At least 24px tall, so a thin theme is easy to click and drag in the builder. It applies
  // on published pages too, so the builder shows what visitors see.
  return (
    <Box
      data-cy="e2e-themed-divider"
      role="separator"
      maxWidth={BUILDER_CONTENT_MAX_WIDTH}
      margin="0 auto"
      px={padding}
      minHeight="24px"
      display="flex"
      flexDirection="column"
      justifyContent="center"
    >
      <Layout />
    </Box>
  );
};

ThemedDivider.craft = {
  custom: {
    title: messages.dividerTitle,
  },
};

export const themedDividerTitle = messages.dividerTitle;

export default ThemedDivider;
