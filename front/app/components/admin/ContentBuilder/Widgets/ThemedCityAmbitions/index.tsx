import React from 'react';

import { UserComponent } from '@craftjs/core';

import { useIntl } from 'utils/cl-intl';

import { toColorScheme } from '../_themed/colorSchemes';
import useThemedWidget from '../_themed/useThemedWidget';
import WidgetFrame from '../_themed/WidgetFrame';
import WidgetPlaceholder from '../WidgetPlaceholder';

import { toAmbitions } from './ambitions';
import CityAmbitionsView from './CityAmbitionsView';
import { ViewAmbition } from './layout';
import messages from './messages';
import Settings from './Settings';
import { ThemedCityAmbitionsProps } from './types';

// Every public builder must resolve this widget: a saved layout naming a widget its builder
// does not know fails to load.
const ThemedCityAmbitions: UserComponent<ThemedCityAmbitionsProps> = ({
  eyebrowMultiloc,
  titleMultiloc,
  titleHighlightMultiloc,
  introMultiloc,
  ambitions,
  footnoteMultiloc,
  colorScheme,
}) => {
  const { widgetTheme, palette, fonts, text, inEditor } = useThemedWidget();
  const { formatMessage } = useIntl();
  if (!palette) return null;

  // A commitment without a title is not drawn.
  const viewAmbitions: ViewAmbition[] = toAmbitions(ambitions).flatMap(
    (ambition) => {
      const title = text(ambition.titleMultiloc);
      return title
        ? [
            {
              key: ambition.id,
              title,
              description: text(ambition.descriptionMultiloc),
              status: text(ambition.statusMultiloc),
              progress: ambition.progress,
            },
          ]
        : [];
    }
  );

  if (viewAmbitions.length === 0) {
    if (!inEditor) return null;
    return (
      <WidgetFrame dataCy="e2e-themed-city-ambitions">
        {() => (
          <WidgetPlaceholder iconName="flag">
            {formatMessage(messages.noAmbitions)}
          </WidgetPlaceholder>
        )}
      </WidgetFrame>
    );
  }

  return (
    <WidgetFrame dataCy="e2e-themed-city-ambitions">
      {(width) => (
        <CityAmbitionsView
          widgetTheme={widgetTheme}
          palette={palette}
          colorScheme={toColorScheme(colorScheme, widgetTheme)}
          fonts={fonts}
          width={width}
          eyebrow={text(eyebrowMultiloc)}
          title={text(titleMultiloc)}
          titleHighlight={text(titleHighlightMultiloc)}
          intro={text(introMultiloc)}
          footnote={text(footnoteMultiloc)}
          ambitions={viewAmbitions}
        />
      )}
    </WidgetFrame>
  );
};

ThemedCityAmbitions.craft = {
  related: {
    settings: Settings,
  },
  custom: {
    title: messages.cityAmbitionsTitle,
  },
};

export const themedCityAmbitionsTitle = messages.cityAmbitionsTitle;

export default ThemedCityAmbitions;
