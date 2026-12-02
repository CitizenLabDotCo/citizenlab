import React, { useContext } from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import { BUILDER_CONTENT_MAX_WIDTH } from 'components/admin/ContentBuilder/constants';
import useCraftComponentDefaultPadding from 'components/admin/ContentBuilder/useCraftComponentDefaultPadding';
import { VerticalRhythmContext } from 'components/admin/ContentBuilder/verticalRhythm';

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
  // Where the page spaces its widgets itself, the kit's own vertical padding would double
  // the gap around the divider.
  const pageSpacesWidgets = useContext(VerticalRhythmContext);
  const Layout = LAYOUTS[brandStyle];

  // The minimum height keeps a thin style easy to click and drag in the builder.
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
      <Layout withPadding={!pageSpacesWidgets} />
    </Box>
  );
};

export default Divider;
