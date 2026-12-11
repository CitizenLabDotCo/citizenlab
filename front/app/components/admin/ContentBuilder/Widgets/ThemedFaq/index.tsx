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
import { LayoutProps, ViewQuestion } from './layout';
import messages from './messages';
import { toQuestions } from './questions';
import Settings from './Settings';
import { ThemedFaqProps } from './types';

const LAYOUTS: Record<WidgetTheme, ComponentType<LayoutProps>> = {
  friendly: Friendly,
  calm: Calm,
  civic: Civic,
};

// Every public builder must resolve this widget: a saved layout naming a widget its builder
// does not know fails to load.
const ThemedFaq: UserComponent<ThemedFaqProps> = ({
  eyebrowMultiloc,
  titleMultiloc,
  titleHighlightMultiloc,
  questions,
  colorScheme,
}) => {
  const { widgetTheme, palette, fonts, text, inEditor } = useThemedWidget();
  const { formatMessage } = useIntl();
  if (!palette) return null;

  // A question with no text cannot be opened, so it is not drawn.
  const viewQuestions: ViewQuestion[] = toQuestions(questions).flatMap(
    (item) => {
      const question = text(item.questionMultiloc);
      return question
        ? [{ key: item.id, question, answer: text(item.answerMultiloc) }]
        : [];
    }
  );

  if (viewQuestions.length === 0) {
    if (!inEditor) return null;
    return (
      <WidgetFrame dataCy="e2e-themed-faq">
        {() => (
          <WidgetPlaceholder iconName="question-circle">
            {formatMessage(messages.noQuestions)}
          </WidgetPlaceholder>
        )}
      </WidgetFrame>
    );
  }

  const Layout = LAYOUTS[widgetTheme];
  return (
    <WidgetFrame dataCy="e2e-themed-faq">
      {(width) => (
        <Box data-cy={`e2e-themed-faq-${widgetTheme}`}>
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
            questions={viewQuestions}
          />
        </Box>
      )}
    </WidgetFrame>
  );
};

ThemedFaq.craft = {
  related: {
    settings: Settings,
  },
  custom: {
    title: messages.faqTitle,
  },
};

export const themedFaqTitle = messages.faqTitle;

export default ThemedFaq;
