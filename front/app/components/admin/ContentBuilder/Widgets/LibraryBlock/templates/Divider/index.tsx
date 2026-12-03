import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import { BUILDER_CONTENT_MAX_WIDTH } from 'components/admin/ContentBuilder/constants';
import useCraftComponentDefaultPadding from 'components/admin/ContentBuilder/useCraftComponentDefaultPadding';

import useBrandStyle from '../../useBrandStyle';

import Editorial from './Editorial';
import Friendly from './Friendly';
import Magazine from './Magazine';

const LAYOUTS = {
  editorial: Editorial,
  friendly: Friendly,
  magazine: Magazine,
};

const Divider = () => {
  const brandStyle = useBrandStyle();
  const padding = useCraftComponentDefaultPadding();
  const Layout = LAYOUTS[brandStyle];

  // At least 24px tall, so a thin style is easy to click and drag in the builder. It applies
  // on published pages too, so the builder shows what visitors see.
  return (
    <Box
      data-cy="e2e-library-divider"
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

export default Divider;
