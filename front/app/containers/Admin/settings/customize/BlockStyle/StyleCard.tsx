import React from 'react';

import {
  Box,
  Radio,
  Text,
  colors as libraryColors,
  stylingConsts,
} from '@citizenlab/cl2-component-library';
import { MessageDescriptor } from 'react-intl';

import { BrandStyle } from 'hooks/useBrandStyle';

import { FormattedMessage } from 'utils/cl-intl';

import { BrandingColors } from '../Branding';

import StylePreview from './StylePreview';

interface Props {
  brandStyle: BrandStyle;
  name: MessageDescriptor;
  description: MessageDescriptor;
  selectedStyle: BrandStyle;
  colors: BrandingColors;
  onChange: (brandStyle: BrandStyle) => void;
}

const StyleCard = ({
  brandStyle,
  name,
  description,
  selectedStyle,
  colors,
  onChange,
}: Props) => (
  <Box
    border={`solid 1px ${
      brandStyle === selectedStyle
        ? libraryColors.primary
        : libraryColors.grey400
    }`}
    borderRadius={stylingConsts.borderRadius}
    p="16px"
    mb="12px"
  >
    <Radio
      id={`block-style-${brandStyle}`}
      name="block-style"
      value={brandStyle}
      currentValue={selectedStyle}
      onChange={onChange}
      dataCy={`e2e-block-style-${brandStyle}`}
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
    <Box
      as="label"
      htmlFor={`block-style-${brandStyle}`}
      display="block"
      cursor="pointer"
    >
      <StylePreview brandStyle={brandStyle} colors={colors} />
    </Box>
  </Box>
);

export default StyleCard;
