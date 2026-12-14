import React from 'react';

import {
  Box,
  Radio,
  Text,
  colors as libraryColors,
  stylingConsts,
} from '@citizenlab/cl2-component-library';
import { MessageDescriptor } from 'react-intl';

import { WidgetTheme } from 'hooks/useWidgetTheme';

import { FormattedMessage } from 'utils/cl-intl';

interface Props {
  widgetTheme: WidgetTheme;
  name: MessageDescriptor;
  description: MessageDescriptor;
  selectedTheme: WidgetTheme;
  onChange: (widgetTheme: WidgetTheme) => void;
}

const ThemeCard = ({
  widgetTheme,
  name,
  description,
  selectedTheme,
  onChange,
}: Props) => (
  <Box
    border={`solid 1px ${
      widgetTheme === selectedTheme
        ? libraryColors.primary
        : libraryColors.grey400
    }`}
    borderRadius={stylingConsts.borderRadius}
    p="16px"
    mb="12px"
  >
    <Radio
      id={`widget-theme-${widgetTheme}`}
      name="widget-theme"
      value={widgetTheme}
      currentValue={selectedTheme}
      onChange={onChange}
      label={
        <Box>
          <Text m="0px" fontWeight="bold">
            <FormattedMessage {...name} />
          </Text>
          <Text m="0px" variant="bodyS" color="textSecondary">
            <FormattedMessage {...description} />
          </Text>
        </Box>
      }
    />
  </Box>
);

export default ThemeCard;
