import React from 'react';

import { WidgetTheme } from 'hooks/useWidgetTheme';

import { getThemeFonts } from 'components/admin/ContentBuilder/Widgets/_themed/fonts';
import { WidgetPalette } from 'components/admin/ContentBuilder/Widgets/_themed/palette';
import CityAmbitionsView from 'components/admin/ContentBuilder/Widgets/ThemedCityAmbitions/CityAmbitionsView';
import cityAmbitionsMessages from 'components/admin/ContentBuilder/Widgets/ThemedCityAmbitions/messages';

import { useIntl } from 'utils/cl-intl';

import DesktopScaled, { DESKTOP_WIDTH } from './DesktopScaled';

interface Props {
  palette: WidgetPalette;
  widgetTheme: WidgetTheme;
  hasCustomFont: boolean;
}

// The City ambitions widget with its sample copy, on the Dark combination, in the colours and
// theme being edited.
const CityAmbitionsSample = ({
  palette,
  widgetTheme,
  hasCustomFont,
}: Props) => {
  const { formatMessage } = useIntl();

  const ambitions = [
    {
      key: '1',
      title: formatMessage(cityAmbitionsMessages.defaultAmbitionTitle1),
      description: formatMessage(
        cityAmbitionsMessages.defaultAmbitionDescription1
      ),
      status: formatMessage(cityAmbitionsMessages.defaultStatusOnTrack),
      progress: 48,
    },
    {
      key: '2',
      title: formatMessage(cityAmbitionsMessages.defaultAmbitionTitle2),
      description: formatMessage(
        cityAmbitionsMessages.defaultAmbitionDescription2
      ),
      status: formatMessage(cityAmbitionsMessages.defaultStatusInProgress),
      progress: 35,
    },
    {
      key: '3',
      title: formatMessage(cityAmbitionsMessages.defaultAmbitionTitle3),
      description: formatMessage(
        cityAmbitionsMessages.defaultAmbitionDescription3
      ),
      status: formatMessage(cityAmbitionsMessages.defaultStatusEarlyDays),
      progress: 20,
    },
  ];

  return (
    <DesktopScaled>
      <CityAmbitionsView
        widgetTheme={widgetTheme}
        palette={palette}
        colorScheme="dark"
        fonts={getThemeFonts(widgetTheme, hasCustomFont)}
        width={DESKTOP_WIDTH}
        eyebrow={formatMessage(cityAmbitionsMessages.defaultEyebrow)}
        title={formatMessage(cityAmbitionsMessages.defaultTitle)}
        titleHighlight={formatMessage(
          cityAmbitionsMessages.defaultTitleHighlight
        )}
        intro={formatMessage(cityAmbitionsMessages.defaultIntro)}
        footnote={formatMessage(cityAmbitionsMessages.defaultFootnote)}
        ambitions={ambitions}
      />
    </DesktopScaled>
  );
};

export default CityAmbitionsSample;
