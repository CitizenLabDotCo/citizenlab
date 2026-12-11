import React, { ReactNode } from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import useElementWidth from 'hooks/useElementWidth';

import { BUILDER_CONTENT_MAX_WIDTH } from 'components/admin/ContentBuilder/constants';
import useCraftComponentDefaultPadding from 'components/admin/ContentBuilder/useCraftComponentDefaultPadding';

interface Props {
  dataCy: string;
  // Drawn with the width of the space inside the frame.
  children: (width: number) => ReactNode;
}

// The space a themed widget takes on the page, as wide as the page's content. Themed widgets
// never pad themselves vertically: the spacing between widgets is the builder's.
const WidgetFrame = ({ dataCy, children }: Props) => {
  const padding = useCraftComponentDefaultPadding();
  const { width, ref } = useElementWidth<HTMLDivElement>();

  return (
    <Box
      data-cy={dataCy}
      maxWidth={BUILDER_CONTENT_MAX_WIDTH}
      margin="0 auto"
      px={padding}
    >
      <Box ref={ref}>{children(width)}</Box>
    </Box>
  );
};

export default WidgetFrame;
