import React from 'react';

import { Text } from '@citizenlab/cl2-component-library';

import useFeatureFlag from 'hooks/useFeatureFlag';
import useHasCustomFont from 'hooks/useHasCustomFont';
import { WidgetTheme } from 'hooks/useWidgetTheme';

import { SectionField, SubSectionTitle } from 'components/admin/Section';

import { FormattedMessage } from 'utils/cl-intl';

import { BrandingColors } from '../types';

import ContrastChecks from './ContrastChecks';
import getEditedPalette from './getEditedPalette';
import messages from './messages';
import SampleBlocks from './SampleBlocks';
import ToneTable from './ToneTable';

interface Props {
  colors: BrandingColors;
  widgetTheme: WidgetTheme;
}

// Worked out from the colours as edited, so a change shows before it is saved.
const ColorTones = ({ colors, widgetTheme }: Props) => {
  const themedWidgetsEnabled = useFeatureFlag({ name: 'themed_widgets' });
  const hasCustomFont = useHasCustomFont();

  const widgetPalette = getEditedPalette(colors);
  if (!themedWidgetsEnabled || !widgetPalette) return null;

  return (
    <SectionField data-cy="e2e-color-tones">
      <SubSectionTitle>
        <FormattedMessage {...messages.title2} />
      </SubSectionTitle>
      <Text mt="0px" mb="0px" color="textSecondary">
        <FormattedMessage {...messages.description2} />
      </Text>
      <ToneTable
        primary={widgetPalette.primary}
        secondary={widgetPalette.secondary}
      />
      <SampleBlocks
        widgetPalette={widgetPalette}
        widgetTheme={widgetTheme}
        hasCustomFont={hasCustomFont}
      />
      <Text mt="8px" mb="0px" color="textSecondary">
        <FormattedMessage {...messages.samplesCaption2} />
      </Text>
      <ContrastChecks widgetPalette={widgetPalette} widgetTheme={widgetTheme} />
    </SectionField>
  );
};

export default ColorTones;
