import React, { ComponentType } from 'react';

import { Box } from '@citizenlab/cl2-component-library';
import { UserComponent } from '@craftjs/core';

import { WidgetTheme } from 'hooks/useWidgetTheme';

import { useIntl } from 'utils/cl-intl';

import { getSurface, toColorScheme } from '../_themed/colorSchemes';
import { toLinkTarget } from '../_themed/link';
import { optionalString } from '../_themed/props';
import useThemedWidget from '../_themed/useThemedWidget';
import WidgetFrame from '../_themed/WidgetFrame';
import WidgetPlaceholder from '../WidgetPlaceholder';

import Calm from './Calm';
import Civic from './Civic';
import Friendly from './Friendly';
import { LayoutProps } from './layout';
import messages from './messages';
import Settings from './Settings';
import { ThemedStoryOfTheMonthProps } from './types';

const LAYOUTS: Record<WidgetTheme, ComponentType<LayoutProps>> = {
  friendly: Friendly,
  calm: Calm,
  civic: Civic,
};

// Every public builder must resolve this widget: a saved layout naming a widget its builder
// does not know fails to load.
const ThemedStoryOfTheMonth: UserComponent<ThemedStoryOfTheMonthProps> = ({
  eyebrowMultiloc,
  quoteMultiloc,
  whoMultiloc,
  changeLabelMultiloc,
  changeMultiloc,
  linkLabelMultiloc,
  linkUrl,
  colorScheme,
}) => {
  const { widgetTheme, palette, fonts, text, inEditor } = useThemedWidget();
  const { formatMessage } = useIntl();
  if (!palette) return null;

  const quote = text(quoteMultiloc);
  const change = text(changeMultiloc);
  // The button needs both a text and a safe address.
  const linkLabel = text(linkLabelMultiloc);
  const target = toLinkTarget(optionalString(linkUrl), window.location.host);

  if (!quote && !change) {
    if (!inEditor) return null;
    return (
      <WidgetFrame dataCy="e2e-themed-story-of-the-month">
        {() => (
          <WidgetPlaceholder iconName="chat-bubble">
            {formatMessage(messages.noStory)}
          </WidgetPlaceholder>
        )}
      </WidgetFrame>
    );
  }

  const Layout = LAYOUTS[widgetTheme];
  return (
    <WidgetFrame dataCy="e2e-themed-story-of-the-month">
      {(width) => (
        <Box data-cy={`e2e-themed-story-of-the-month-${widgetTheme}`}>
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
            quote={quote}
            who={text(whoMultiloc)}
            changeLabel={text(changeLabelMultiloc)}
            change={change}
            link={
              linkLabel && target ? { label: linkLabel, target } : undefined
            }
          />
        </Box>
      )}
    </WidgetFrame>
  );
};

ThemedStoryOfTheMonth.craft = {
  related: {
    settings: Settings,
  },
  custom: {
    title: messages.storyOfTheMonthTitle,
  },
};

export const themedStoryOfTheMonthTitle = messages.storyOfTheMonthTitle;

export default ThemedStoryOfTheMonth;
