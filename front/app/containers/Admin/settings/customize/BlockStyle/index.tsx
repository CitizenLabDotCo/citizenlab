import React from 'react';

import { Box, Text } from '@citizenlab/cl2-component-library';
import { MessageDescriptor } from 'react-intl';

import useAppConfiguration from 'api/app_configuration/useAppConfiguration';

import { BrandStyle } from 'hooks/useBrandStyle';
import useFeatureFlag from 'hooks/useFeatureFlag';

import { SectionField, SubSectionTitle } from 'components/admin/Section';

import { FormattedMessage } from 'utils/cl-intl';

import { BrandingColors } from '../Branding';
import messages from '../messages';

import StyleCard from './StyleCard';

const OPTIONS: {
  brandStyle: BrandStyle;
  name: MessageDescriptor;
  description: MessageDescriptor;
}[] = [
  {
    brandStyle: 'editorial',
    name: messages.blockStyleEditorial,
    description: messages.blockStyleEditorialDescription,
  },
  {
    brandStyle: 'friendly',
    name: messages.blockStyleFriendly,
    description: messages.blockStyleFriendlyDescription,
  },
  {
    brandStyle: 'magazine',
    name: messages.blockStyleMagazine,
    description: messages.blockStyleMagazineDescription,
  },
];

interface Props {
  value: BrandStyle;
  colors: BrandingColors;
  onChange: (brandStyle: BrandStyle) => void;
}

const BlockStyle = ({ value, colors, onChange }: Props) => {
  const blockLibraryEnabled = useFeatureFlag({ name: 'block_library' });
  const { data: appConfiguration } = useAppConfiguration();

  if (!blockLibraryEnabled) return null;

  const hasCustomFont =
    !!appConfiguration?.data.attributes.style?.customFontName;

  return (
    <SectionField>
      <Box as="fieldset" border="none" p="0px" m="0px">
        <legend>
          <SubSectionTitle className="intercom-settings-tab-branding-block-style">
            <FormattedMessage {...messages.blockStyleTitle} />
          </SubSectionTitle>
        </legend>
        <Text mt="0px" mb="16px" color="textSecondary">
          <FormattedMessage {...messages.blockStyleDescription} />
          {hasCustomFont && (
            <>
              {' '}
              <FormattedMessage {...messages.blockStyleCustomFontNote} />
            </>
          )}
        </Text>
        {OPTIONS.map(({ brandStyle, name, description }) => (
          <StyleCard
            key={brandStyle}
            brandStyle={brandStyle}
            name={name}
            description={description}
            selectedStyle={value}
            colors={colors}
            onChange={onChange}
          />
        ))}
      </Box>
    </SectionField>
  );
};

export default BlockStyle;
