import React, { ReactNode } from 'react';

import { Box, Text, colors } from '@citizenlab/cl2-component-library';

type Props = {
  title: string;
  // ExportDropdownItems.
  children: ReactNode;
  // A line above the section, to separate it from the one before.
  withDivider?: boolean;
};

// Legacy counterpart of the design-system MenuSection, for the export
// dropdowns of the Insights page.
const ExportDropdownSection = ({ title, children, withDivider }: Props) => (
  <Box
    role="group"
    aria-label={title}
    borderTop={withDivider ? `1px solid ${colors.divider}` : undefined}
    pt={withDivider ? '8px' : undefined}
  >
    <Text
      aria-hidden
      my="0px"
      px="12px"
      py="4px"
      fontSize="s"
      fontWeight="bold"
      color="textSecondary"
    >
      {title}
    </Text>
    {children}
  </Box>
);

export default ExportDropdownSection;
