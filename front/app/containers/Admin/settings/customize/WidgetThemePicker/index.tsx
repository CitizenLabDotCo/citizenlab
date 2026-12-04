import React from 'react';

import { Box, Text } from '@citizenlab/cl2-component-library';
import { MessageDescriptor } from 'react-intl';

import useAppConfiguration from 'api/app_configuration/useAppConfiguration';

import useFeatureFlag from 'hooks/useFeatureFlag';
import { WidgetTheme } from 'hooks/useWidgetTheme';

import { SectionField, SubSectionTitle } from 'components/admin/Section';

import { FormattedMessage } from 'utils/cl-intl';

import messages from '../messages';
import { BrandingColors } from '../types';

import ThemeCard from './ThemeCard';

const OPTIONS: {
  widgetTheme: WidgetTheme;
  name: MessageDescriptor;
  description: MessageDescriptor;
}[] = [
  {
    widgetTheme: 'editorial',
    name: messages.blockStyleEditorial,
    description: messages.blockStyleEditorialDescription,
  },
  {
    widgetTheme: 'friendly',
    name: messages.blockStyleFriendly,
    description: messages.blockStyleFriendlyDescription,
  },
  {
    widgetTheme: 'magazine',
    name: messages.blockStyleMagazine,
    description: messages.blockStyleMagazineDescription,
  },
];

interface Props {
  value: WidgetTheme;
  colors: BrandingColors;
  onChange: (widgetTheme: WidgetTheme) => void;
}

const WidgetThemePicker = ({ value, colors, onChange }: Props) => {
  const themedWidgetsEnabled = useFeatureFlag({ name: 'themed_widgets' });
  const { data: appConfiguration } = useAppConfiguration();

  if (!themedWidgetsEnabled) return null;

  const hasCustomFont =
    !!appConfiguration?.data.attributes.style?.customFontName;

  return (
    <SectionField>
      <Box as="fieldset" border="none" p="0px" m="0px">
        <legend>
          <SubSectionTitle className="intercom-settings-tab-branding-widget-theme">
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
        {OPTIONS.map(({ widgetTheme, name, description }) => (
          <ThemeCard
            key={widgetTheme}
            widgetTheme={widgetTheme}
            name={name}
            description={description}
            selectedTheme={value}
            colors={colors}
            onChange={onChange}
          />
        ))}
      </Box>
    </SectionField>
  );
};

export default WidgetThemePicker;
