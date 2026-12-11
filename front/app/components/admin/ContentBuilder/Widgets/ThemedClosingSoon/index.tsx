import React, { ComponentType } from 'react';

import { Box } from '@citizenlab/cl2-component-library';
import { UserComponent } from '@craftjs/core';

import useLocalize from 'hooks/useLocalize';
import { WidgetTheme } from 'hooks/useWidgetTheme';

import PhaseTimeLeft from 'components/PhaseTimeLeft';
import getCTAMessage from 'components/ProjectCard/getCTAMessage';

import { useIntl } from 'utils/cl-intl';

import { getSurface, toColorScheme } from '../_themed/colorSchemes';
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
import { ThemedClosingSoonProps } from './types';
import useClosingProject from './useClosingProject';

const LAYOUTS: Record<WidgetTheme, ComponentType<LayoutProps>> = {
  friendly: Friendly,
  calm: Calm,
  civic: Civic,
};

// Every public builder must resolve this widget: a saved layout naming a widget its builder
// does not know fails to load. Residents see nothing when no project is open; the builder
// says why.
const ThemedClosingSoon: UserComponent<ThemedClosingSoonProps> = ({
  labelMultiloc,
  projectId,
  textMultiloc,
  buttonLabelMultiloc,
  colorScheme,
}) => {
  const { widgetTheme, palette, fonts, text, inEditor } = useThemedWidget();
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const state = useClosingProject(optionalString(projectId));

  if (!palette || state.status === 'loading') return null;

  if (state.status === 'hidden') {
    if (!inEditor) return null;
    return (
      <WidgetFrame dataCy="e2e-themed-closing-soon">
        {() => (
          <WidgetPlaceholder iconName="alert-circle">
            <Box>
              <strong>{formatMessage(messages.hidden)}</strong>
              <Box as="span" display="block">
                {formatMessage(messages[state.reason])}
              </Box>
            </Box>
          </WidgetPlaceholder>
        )}
      </WidgetFrame>
    );
  }

  const { project } = state;
  const { phase } = project;
  const endAt = phase.attributes.end_at;
  // The project's own call to action, as its card says it.
  const buttonLabel =
    text(buttonLabelMultiloc) ??
    getCTAMessage({
      phase,
      actionDescriptors: phase.attributes.action_descriptors,
      localize,
      formatMessage,
      hasPublicReport: false,
    }) ??
    formatMessage(messages.fallbackButtonLabel);

  const Layout = LAYOUTS[widgetTheme];
  return (
    <WidgetFrame dataCy="e2e-themed-closing-soon">
      {(width) => (
        <Box data-cy={`e2e-themed-closing-soon-${widgetTheme}`}>
          <Layout
            widgetTheme={widgetTheme}
            surface={getSurface(
              palette,
              widgetTheme,
              toColorScheme(colorScheme, widgetTheme)
            )}
            fonts={fonts}
            width={width}
            label={text(labelMultiloc)}
            timeLeft={
              endAt ? <PhaseTimeLeft currentPhaseEndsAt={endAt} /> : undefined
            }
            title={localize(project.titleMultiloc)}
            text={text(textMultiloc)}
            buttonLabel={buttonLabel}
            target={{ internal: true, path: `/projects/${project.slug}` }}
          />
        </Box>
      )}
    </WidgetFrame>
  );
};

ThemedClosingSoon.craft = {
  related: {
    settings: Settings,
  },
  custom: {
    title: messages.closingSoonTitle,
  },
};

export const themedClosingSoonTitle = messages.closingSoonTitle;

export default ThemedClosingSoon;
