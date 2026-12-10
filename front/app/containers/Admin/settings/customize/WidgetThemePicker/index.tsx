import React from 'react';

import { Box, Text } from '@citizenlab/cl2-component-library';
import { MessageDescriptor } from 'react-intl';

import useAppConfiguration from 'api/app_configuration/useAppConfiguration';

import useFeatureFlag from 'hooks/useFeatureFlag';
import { WidgetTheme } from 'hooks/useWidgetTheme';

import { SectionField, SubSectionTitle } from 'components/admin/Section';

import { FormattedMessage } from 'utils/cl-intl';

import messages from '../messages';

import ThemeCard from './ThemeCard';

const OPTIONS: {
  widgetTheme: WidgetTheme;
  name: MessageDescriptor;
  description: MessageDescriptor;
}[] = [
  {
    widgetTheme: 'friendly',
    name: messages.widgetThemeFriendly,
    description: messages.widgetThemeFriendlyDescription,
  },
  {
    widgetTheme: 'calm',
    name: messages.widgetThemeCalm,
    description: messages.widgetThemeCalmDescription,
  },
  {
    widgetTheme: 'civic',
    name: messages.widgetThemeCivic,
    description: messages.widgetThemeCivicDescription,
  },
];

interface Props {
  value: WidgetTheme;
  onChange: (widgetTheme: WidgetTheme) => void;
}

const WidgetThemePicker = ({ value, onChange }: Props) => {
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
            <FormattedMessage {...messages.widgetThemeTitle} />
          </SubSectionTitle>
        </legend>
        <Text mt="0px" mb="16px" color="textSecondary">
          <FormattedMessage {...messages.widgetThemeDescription} />
          {hasCustomFont && (
            <>
              {' '}
              <FormattedMessage {...messages.widgetThemeCustomFontNote} />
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
            onChange={onChange}
          />
        ))}
      </Box>
    </SectionField>
  );
};

export default WidgetThemePicker;
