import React from 'react';

import { Box, Text } from '@citizenlab/cl2-component-library';

import { IPhaseData } from 'api/phases/types';
import usePhases from 'api/phases/usePhases';
import { getPhaseLandingTab } from 'api/phases/utils';
import useProjectById from 'api/projects/useProjectById';

import useLocale from 'hooks/useLocale';
import useLocalize from 'hooks/useLocalize';

import { getLocale } from 'components/admin/DatePickers/_shared/locales';
import ButtonWithLink from 'components/UI/ButtonWithLink';

import { useIntl } from 'utils/cl-intl';
import Link from 'utils/cl-router/Link';
import { useParams } from 'utils/router';

import messages from '../messages';
import {
  Connector,
  METHOD_LABELS,
  PHASE_TAB_ROUTES,
  PhaseDot,
  Row,
  formatDateRange,
  phaseStatus,
} from '../phaseRowUtils';

import EmptyState from './EmptyState';
import PhaseOptionsMenu from './PhaseOptionsMenu';
import PhaseRowWithOptions from './PhaseRowWithOptions';
import PhaseStep from './PhaseStep';
import SkeletonRows from './SkeletonRows';

interface Props {
  projectId: string;
  variant?: 'sidebar' | 'panel';
  heading?: React.ReactNode;
  withPhaseOptions?: boolean;
}

const TimelinePhases = ({
  projectId,
  variant = 'sidebar',
  heading,
  withPhaseOptions = false,
}: Props) => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const dateLocale = getLocale(useLocale());
  const { phaseId } = useParams({ strict: false });
  const { data: phases } = usePhases(projectId);
  const { data: project } = useProjectById(projectId);

  if (!phases) {
    return null;
  }

  const sortedPhases = [...phases.data].sort((a, b) =>
    a.attributes.start_at.localeCompare(b.attributes.start_at)
  );
  const noEndLabel = formatMessage(messages.phaseNoEndDate);
  const redesign = variant === 'panel';
  // Nothing to manage or read before the project is published.
  const opensOnBuild =
    redesign && project?.data.attributes.publication_status === 'draft';
  const landingTab = (phase: IPhaseData) =>
    opensOnBuild ? 'setup' : getPhaseLandingTab(phase);

  return (
    <Box>
      {heading ?? (
        <Text
          m="0 0 8px 0"
          px="10px"
          fontSize="s"
          fontWeight="bold"
          color="textPrimary"
        >
          {formatMessage(messages.timeline)}
        </Text>
      )}

      {sortedPhases.length === 0 &&
        (redesign ? <SkeletonRows /> : <EmptyState />)}

      <Box
        className="intercom-product-tour-project-timeline-phases"
        data-cy="e2e-timeline-phases"
        display="flex"
        flexDirection="column"
      >
        {sortedPhases.map((phase, index) => {
          const status = phaseStatus(phase);
          const isSelected = phase.id === phaseId;
          const isLast = index === sortedPhases.length - 1;
          const dateText = formatDateRange(
            phase.attributes.start_at,
            phase.attributes.end_at,
            dateLocale,
            noEndLabel
          );
          const methodLabel = formatMessage(
            METHOD_LABELS[phase.attributes.participation_method]
          );

          const row = (
            <Link
              to={PHASE_TAB_ROUTES[landingTab(phase)]}
              params={{ projectId, phaseId: phase.id }}
            >
              {redesign ? (
                <PhaseStep
                  phase={phase}
                  placement="timeline"
                  selected={isSelected}
                  withLine={!isLast}
                  withOptions={withPhaseOptions}
                />
              ) : (
                <Row selected={isSelected}>
                  {sortedPhases.length > 1 && (
                    <Connector isFirst={index === 0} isLast={isLast} />
                  )}
                  <PhaseDot status={status} />
                  <Box
                    flexGrow={1}
                    pb="4px"
                    pr={withPhaseOptions ? '24px' : undefined}
                  >
                    <Text
                      as="span"
                      m="0"
                      fontSize="s"
                      color={
                        status === 'past' ? 'textSecondary' : 'textPrimary'
                      }
                    >
                      {localize(phase.attributes.title_multiloc)}
                    </Text>
                    <Text m="2px 0 0 0" fontSize="xs" color="textSecondary">
                      {dateText} · {methodLabel}
                    </Text>
                  </Box>
                </Row>
              )}
            </Link>
          );

          return withPhaseOptions ? (
            <PhaseRowWithOptions
              key={phase.id}
              options={
                <PhaseOptionsMenu
                  projectId={projectId}
                  phase={phase}
                  variant={variant}
                />
              }
            >
              {row}
            </PhaseRowWithOptions>
          ) : (
            <React.Fragment key={phase.id}>{row}</React.Fragment>
          );
        })}
      </Box>

      {!redesign && (
        <Box
          display="flex"
          mt="4px"
          className="intercom-product-tour-project-timeline-new-phase"
        >
          <ButtonWithLink
            to="/admin/projects/$projectId/phases/new"
            params={{ projectId }}
            buttonStyle="text"
            size="s"
            icon="plus"
            width="auto"
          >
            {formatMessage(messages.newPhase)}
          </ButtonWithLink>
        </Box>
      )}
    </Box>
  );
};

export default TimelinePhases;
