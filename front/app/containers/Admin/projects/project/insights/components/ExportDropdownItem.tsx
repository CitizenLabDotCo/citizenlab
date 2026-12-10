import React from 'react';

import {
  Box,
  Text,
  Icon,
  DropdownListItem,
  colors,
} from '@citizenlab/cl2-component-library';

type Props = {
  label: string;
  // One line under the label saying what the export produces.
  description?: string;
  onClick: () => void;
  // Optional trailing node, e.g. a "beta" badge.
  badge?: React.ReactNode;
  'data-cy'?: string;
};

const ExportDropdownItem = ({
  label,
  description,
  onClick,
  badge,
  ...rest
}: Props) => (
  <DropdownListItem onClick={onClick} data-cy={rest['data-cy']}>
    <Icon name="download" fill={colors.coolGrey600} mr="8px" />
    <Box display="flex" flexDirection="column" alignItems="flex-start">
      <Box display="flex" alignItems="center" gap="6px">
        <Text my="0px">{label}</Text>
        {badge}
      </Box>
      {description && (
        <Text my="0px" fontSize="s" color="textSecondary">
          {description}
        </Text>
      )}
    </Box>
  </DropdownListItem>
);

export default ExportDropdownItem;
