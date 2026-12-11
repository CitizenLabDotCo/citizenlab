import React, { ComponentType } from 'react';

import { Box } from '@citizenlab/cl2-component-library';
import { UserComponent } from '@craftjs/core';

import { WidgetTheme } from 'hooks/useWidgetTheme';

import { useIntl } from 'utils/cl-intl';

import { getSurface, toColorScheme } from '../_themed/colorSchemes';
import useThemedWidget from '../_themed/useThemedWidget';
import WidgetFrame from '../_themed/WidgetFrame';
import WidgetPlaceholder from '../WidgetPlaceholder';

import Calm from './Calm';
import Civic from './Civic';
import Friendly from './Friendly';
import { LayoutProps, ViewPair } from './layout';
import messages from './messages';
import { toPairs } from './pairs';
import Settings from './Settings';
import { ThemedYouSaidWeDidProps } from './types';

const LAYOUTS: Record<WidgetTheme, ComponentType<LayoutProps>> = {
  friendly: Friendly,
  calm: Calm,
  civic: Civic,
};

// Every public builder must resolve this widget: a saved layout naming a widget its builder
// does not know fails to load.
const ThemedYouSaidWeDid: UserComponent<ThemedYouSaidWeDidProps> = ({
  titleMultiloc,
  titleHighlightMultiloc,
  responseLabelMultiloc,
  pairs,
  colorScheme,
}) => {
  const { widgetTheme, palette, fonts, text, inEditor } = useThemedWidget();
  const { formatMessage } = useIntl();
  if (!palette) return null;

  // A pair with nothing said and nothing done is not drawn.
  const viewPairs: ViewPair[] = toPairs(pairs).flatMap((pair) => {
    const quote = text(pair.quoteMultiloc);
    const response = text(pair.responseMultiloc);
    if (!quote && !response) return [];
    return [{ key: pair.id, quote, who: text(pair.whoMultiloc), response }];
  });

  if (viewPairs.length === 0) {
    if (!inEditor) return null;
    return (
      <WidgetFrame dataCy="e2e-themed-you-said-we-did">
        {() => (
          <WidgetPlaceholder iconName="check-circle">
            {formatMessage(messages.noPairs)}
          </WidgetPlaceholder>
        )}
      </WidgetFrame>
    );
  }

  const Layout = LAYOUTS[widgetTheme];
  return (
    <WidgetFrame dataCy="e2e-themed-you-said-we-did">
      {(width) => (
        <Box data-cy={`e2e-themed-you-said-we-did-${widgetTheme}`}>
          <Layout
            widgetTheme={widgetTheme}
            surface={getSurface(
              palette,
              widgetTheme,
              toColorScheme(colorScheme, widgetTheme)
            )}
            fonts={fonts}
            width={width}
            title={text(titleMultiloc)}
            titleHighlight={text(titleHighlightMultiloc)}
            responseLabel={text(responseLabelMultiloc)}
            pairs={viewPairs}
          />
        </Box>
      )}
    </WidgetFrame>
  );
};

ThemedYouSaidWeDid.craft = {
  related: {
    settings: Settings,
  },
  custom: {
    title: messages.youSaidWeDidTitle,
  },
};

export const themedYouSaidWeDidTitle = messages.youSaidWeDidTitle;

export default ThemedYouSaidWeDid;
