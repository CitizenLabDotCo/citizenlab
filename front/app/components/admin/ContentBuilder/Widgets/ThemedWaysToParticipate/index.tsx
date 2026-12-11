import React, { ComponentType } from 'react';

import { Box } from '@citizenlab/cl2-component-library';
import { UserComponent } from '@craftjs/core';

import { WidgetTheme } from 'hooks/useWidgetTheme';

import { useIntl } from 'utils/cl-intl';

import { getSurface, toColorScheme } from '../_themed/colorSchemes';
import { toLinkTarget } from '../_themed/link';
import useThemedWidget from '../_themed/useThemedWidget';
import WidgetFrame from '../_themed/WidgetFrame';
import WidgetPlaceholder from '../WidgetPlaceholder';

import Calm from './Calm';
import Civic from './Civic';
import Friendly from './Friendly';
import { LayoutProps, ViewWay } from './layout';
import messages from './messages';
import Settings from './Settings';
import { ThemedWaysToParticipateProps } from './types';
import { toWays } from './ways';

const LAYOUTS: Record<WidgetTheme, ComponentType<LayoutProps>> = {
  friendly: Friendly,
  calm: Calm,
  civic: Civic,
};

// Every public builder must resolve this widget: a saved layout naming a widget its builder
// does not know fails to load.
const ThemedWaysToParticipate: UserComponent<ThemedWaysToParticipateProps> = ({
  eyebrowMultiloc,
  titleMultiloc,
  titleHighlightMultiloc,
  ways,
  colorScheme,
}) => {
  const { widgetTheme, palette, fonts, text, inEditor } = useThemedWidget();
  const { formatMessage } = useIntl();
  if (!palette) return null;

  // A way without a title is not drawn. One without a safe address is drawn, but not as a
  // link. The numbers count the ways drawn.
  const viewWays: ViewWay[] = toWays(ways)
    .flatMap((way) => {
      const title = text(way.titleMultiloc);
      return title ? [{ way, title }] : [];
    })
    .map(({ way, title }, index) => ({
      key: way.id,
      number: String(index + 1).padStart(2, '0'),
      title,
      text: text(way.textMultiloc),
      target: toLinkTarget(way.url, window.location.host),
    }));

  if (viewWays.length === 0) {
    if (!inEditor) return null;
    return (
      <WidgetFrame dataCy="e2e-themed-ways-to-participate">
        {() => (
          <WidgetPlaceholder iconName="arrow-right">
            {formatMessage(messages.noWays)}
          </WidgetPlaceholder>
        )}
      </WidgetFrame>
    );
  }

  const Layout = LAYOUTS[widgetTheme];
  return (
    <WidgetFrame dataCy="e2e-themed-ways-to-participate">
      {(width) => (
        <Box data-cy={`e2e-themed-ways-to-participate-${widgetTheme}`}>
          <Layout
            widgetTheme={widgetTheme}
            surface={getSurface(
              palette,
              widgetTheme,
              toColorScheme(colorScheme, widgetTheme)
            )}
            fonts={fonts}
            width={width}
            eyebrow={text(eyebrowMultiloc)}
            title={text(titleMultiloc)}
            titleHighlight={text(titleHighlightMultiloc)}
            ways={viewWays}
          />
        </Box>
      )}
    </WidgetFrame>
  );
};

ThemedWaysToParticipate.craft = {
  related: {
    settings: Settings,
  },
  custom: {
    title: messages.waysToParticipateTitle,
  },
};

export const themedWaysToParticipateTitle = messages.waysToParticipateTitle;

export default ThemedWaysToParticipate;
