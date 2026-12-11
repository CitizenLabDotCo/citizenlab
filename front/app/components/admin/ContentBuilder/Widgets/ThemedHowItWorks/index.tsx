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
import { LayoutProps, ViewStep } from './layout';
import messages from './messages';
import Settings from './Settings';
import { toSteps } from './steps';
import { ThemedHowItWorksProps } from './types';

const LAYOUTS: Record<WidgetTheme, ComponentType<LayoutProps>> = {
  friendly: Friendly,
  calm: Calm,
  civic: Civic,
};

// Every public builder must resolve this widget: a saved layout naming a widget its builder
// does not know fails to load.
const ThemedHowItWorks: UserComponent<ThemedHowItWorksProps> = ({
  eyebrowMultiloc,
  titleMultiloc,
  titleHighlightMultiloc,
  steps,
  colorScheme,
}) => {
  const { widgetTheme, palette, fonts, text, inEditor } = useThemedWidget();
  const { formatMessage } = useIntl();
  if (!palette) return null;

  // A step with neither a title nor a text is not drawn.
  const viewSteps: ViewStep[] = toSteps(steps).flatMap((step) => {
    const title = text(step.titleMultiloc);
    const stepText = text(step.textMultiloc);
    return title || stepText ? [{ key: step.id, title, text: stepText }] : [];
  });

  if (viewSteps.length === 0) {
    if (!inEditor) return null;
    return (
      <WidgetFrame dataCy="e2e-themed-how-it-works">
        {() => (
          <WidgetPlaceholder iconName="list">
            {formatMessage(messages.noSteps)}
          </WidgetPlaceholder>
        )}
      </WidgetFrame>
    );
  }

  const Layout = LAYOUTS[widgetTheme];
  return (
    <WidgetFrame dataCy="e2e-themed-how-it-works">
      {(width) => (
        <Box data-cy={`e2e-themed-how-it-works-${widgetTheme}`}>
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
            steps={viewSteps}
          />
        </Box>
      )}
    </WidgetFrame>
  );
};

ThemedHowItWorks.craft = {
  related: {
    settings: Settings,
  },
  custom: {
    title: messages.howItWorksTitle,
  },
};

export const themedHowItWorksTitle = messages.howItWorksTitle;

export default ThemedHowItWorks;
