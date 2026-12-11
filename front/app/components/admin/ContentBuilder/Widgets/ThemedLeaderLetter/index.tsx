import React, { ComponentType } from 'react';

import { Box } from '@citizenlab/cl2-component-library';
import { UserComponent } from '@craftjs/core';

import { WidgetTheme } from 'hooks/useWidgetTheme';

import { useIntl } from 'utils/cl-intl';

import { getSurface, toColorScheme } from '../_themed/colorSchemes';
import { toImage } from '../_themed/props';
import useThemedWidget from '../_themed/useThemedWidget';
import WidgetFrame from '../_themed/WidgetFrame';
import WidgetPlaceholder from '../WidgetPlaceholder';

import Calm from './Calm';
import Civic from './Civic';
import Friendly from './Friendly';
import { LayoutProps } from './layout';
import messages from './messages';
import Settings from './Settings';
import { ThemedLeaderLetterProps } from './types';

const LAYOUTS: Record<WidgetTheme, ComponentType<LayoutProps>> = {
  friendly: Friendly,
  calm: Calm,
  civic: Civic,
};

// Every public builder must resolve this widget: a saved layout naming a widget its builder
// does not know fails to load.
const ThemedLeaderLetter: UserComponent<ThemedLeaderLetterProps> = ({
  image,
  alt,
  captionMultiloc,
  eyebrowMultiloc,
  letterMultiloc,
  secondParagraphMultiloc,
  nameMultiloc,
  roleMultiloc,
  colorScheme,
}) => {
  const { widgetTheme, palette, fonts, text, inEditor } = useThemedWidget();
  const { formatMessage } = useIntl();
  if (!palette) return null;

  const letter = text(letterMultiloc);
  if (!letter) {
    if (!inEditor) return null;
    return (
      <WidgetFrame dataCy="e2e-themed-leader-letter">
        {() => (
          <WidgetPlaceholder iconName="email">
            {formatMessage(messages.noLetter)}
          </WidgetPlaceholder>
        )}
      </WidgetFrame>
    );
  }

  // No default illustration: without an upload the photo is left out.
  const storedImage = toImage(image);
  const Layout = LAYOUTS[widgetTheme];
  return (
    <WidgetFrame dataCy="e2e-themed-leader-letter">
      {(width) => (
        <Box data-cy={`e2e-themed-leader-letter-${widgetTheme}`}>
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
            letter={letter}
            secondParagraph={text(secondParagraphMultiloc)}
            name={text(nameMultiloc)}
            role={text(roleMultiloc)}
          />
        </Box>
      )}
    </WidgetFrame>
  );
};

ThemedLeaderLetter.craft = {
  related: {
    settings: Settings,
  },
  custom: {
    title: messages.leaderLetterTitle,
  },
};

export const themedLeaderLetterTitle = messages.leaderLetterTitle;

export default ThemedLeaderLetter;
