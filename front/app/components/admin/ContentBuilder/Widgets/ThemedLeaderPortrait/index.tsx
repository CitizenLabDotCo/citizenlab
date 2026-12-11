import React, { ComponentType } from 'react';

import { Box } from '@citizenlab/cl2-component-library';
import { UserComponent } from '@craftjs/core';

import { WidgetTheme } from 'hooks/useWidgetTheme';

import { useIntl } from 'utils/cl-intl';

import { getSurface, toColorScheme } from '../_themed/colorSchemes';
import { toLinkTarget } from '../_themed/link';
import { optionalString, toImage } from '../_themed/props';
import useThemedWidget from '../_themed/useThemedWidget';
import WidgetFrame from '../_themed/WidgetFrame';
import WidgetPlaceholder from '../WidgetPlaceholder';

import Calm from './Calm';
import Friendly from './Friendly';
import { LayoutProps } from './layout';
import messages from './messages';
import Settings from './Settings';
import { ThemedLeaderPortraitProps } from './types';

// Civic draws the portrait as Friendly does, with its own radius and quote spacing.
const LAYOUTS: Record<WidgetTheme, ComponentType<LayoutProps>> = {
  friendly: Friendly,
  calm: Calm,
  civic: Friendly,
};

// Every public builder must resolve this widget: a saved layout naming a widget its builder
// does not know fails to load.
const ThemedLeaderPortrait: UserComponent<ThemedLeaderPortraitProps> = ({
  image,
  alt,
  captionMultiloc,
  eyebrowMultiloc,
  quoteMultiloc,
  nameMultiloc,
  roleMultiloc,
  paragraphMultiloc,
  linkLabelMultiloc,
  linkUrl,
  colorScheme,
}) => {
  const { widgetTheme, palette, fonts, text, inEditor } = useThemedWidget();
  const { formatMessage } = useIntl();
  if (!palette) return null;

  const quote = text(quoteMultiloc);
  if (!quote) {
    if (!inEditor) return null;
    return (
      <WidgetFrame dataCy="e2e-themed-leader-portrait">
        {() => (
          <WidgetPlaceholder iconName="user-circle">
            {formatMessage(messages.noQuote)}
          </WidgetPlaceholder>
        )}
      </WidgetFrame>
    );
  }

  // No default illustration: without an upload the photo is left out. The button needs
  // both a text and a safe address.
  const storedImage = toImage(image);
  const linkLabel = text(linkLabelMultiloc);
  const target = toLinkTarget(optionalString(linkUrl), window.location.host);
  const Layout = LAYOUTS[widgetTheme];
  return (
    <WidgetFrame dataCy="e2e-themed-leader-portrait">
      {(width) => (
        <Box data-cy={`e2e-themed-leader-portrait-${widgetTheme}`}>
          <Layout
            widgetTheme={widgetTheme}
            surface={getSurface(
              palette,
              widgetTheme,
              toColorScheme(colorScheme, widgetTheme)
            )}
            fonts={fonts}
            width={width}
            image={
              storedImage
                ? {
                    url: storedImage.imageUrl,
                    alt: text(alt) ?? '',
                    caption: text(captionMultiloc),
                  }
                : undefined
            }
            eyebrow={text(eyebrowMultiloc)}
            quote={quote}
            name={text(nameMultiloc)}
            role={text(roleMultiloc)}
            paragraph={text(paragraphMultiloc)}
            link={
              linkLabel && target ? { label: linkLabel, target } : undefined
            }
          />
        </Box>
      )}
    </WidgetFrame>
  );
};

ThemedLeaderPortrait.craft = {
  related: {
    settings: Settings,
  },
  custom: {
    title: messages.leaderPortraitTitle,
  },
};

export const themedLeaderPortraitTitle = messages.leaderPortraitTitle;

export default ThemedLeaderPortrait;
