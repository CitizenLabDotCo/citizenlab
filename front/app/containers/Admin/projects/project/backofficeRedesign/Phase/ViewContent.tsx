import React, { ReactNode } from 'react';

import useAppConfiguration from 'api/app_configuration/useAppConfiguration';
import { PhaseInsightsParticipationMetrics } from 'api/phase_insights/types';
import usePhaseInsights from 'api/phase_insights/usePhaseInsights';
import { IPhaseData } from 'api/phases/types';
import useProjectById from 'api/projects/useProjectById';

import { useIntl } from 'utils/cl-intl';

import inputManagerMessages from '../InputManager/messages';
import OfflineCollection from '../InputManager/SideColumn/OfflineCollection';
import OfflineFormsButton from '../InputManager/SideColumn/OfflineFormsButton';
import InsightsSkeleton from '../WorkspaceSkeleton/InsightsSkeleton';

import EmptyState from './EmptyState';
import LateParticipationDescription from './LateParticipationDescription';
import ManageLayout from './ManageLayout';
import messages from './messages';
import { PhaseViewKey } from './usePhaseViews';
import styles from './ViewContent.module.css';
import 'design-system/tokens.css';

interface Responses {
  metrics?: PhaseInsightsParticipationMetrics;
}

// Insights include visits and offline participation, even without inputs.
const isPhaseEmpty = (
  { attributes }: IPhaseData,
  view: Props['view'],
  { metrics }: Responses
) => {
  if (view === 'insights') {
    // Visitors are all a document's Insights count, so zero visitors is its
    // dashboard's answer rather than an empty view.
    if (!metrics || attributes.participation_method === 'document_annotation') {
      return false;
    }

    const activity = [
      metrics.visitors,
      metrics.participants ?? 0,
      metrics.ideation?.ideas_posted ?? 0,
      metrics.ideation?.comments_posted ?? 0,
      metrics.ideation?.reactions ?? 0,
      metrics.proposals?.ideas_posted ?? 0,
      metrics.proposals?.comments_posted ?? 0,
      metrics.proposals?.reactions ?? 0,
      metrics.voting?.online_votes ?? 0,
      metrics.voting?.offline_votes ?? 0,
      metrics.budgeting?.online_picks ?? 0,
      metrics.budgeting?.offline_picks ?? 0,
      metrics.native_survey?.surveys_submitted ?? 0,
      metrics.survey?.surveys_submitted ?? 0,
      metrics.poll?.responses ?? 0,
      metrics.common_ground?.reactions ?? 0,
      metrics.volunteering?.volunteerings ?? 0,
    ];
    return activity.every((count) => count === 0);
  }

  // These managers provide their own empty state and collection actions.
  if (
    [
      'ideation',
      'proposals',
      'voting',
      'common_ground',
      'volunteering',
    ].includes(attributes.participation_method)
  ) {
    return false;
  }

  return attributes.ideas_count === 0;
};

// Admins can add participation after a phase ends (paper forms, offline
// votes). Insights only counts what falls inside the phase dates, so such a
// phase looks empty there although it has participation.
const LATE_PARTICIPATION_METHODS = [
  'ideation',
  'proposals',
  'voting',
  'native_survey',
];

const hasParticipationOutsideDates = ({ attributes }: IPhaseData) => {
  if (!LATE_PARTICIPATION_METHODS.includes(attributes.participation_method)) {
    return false;
  }

  if (attributes.participation_method === 'voting') {
    return attributes.votes_count + attributes.manual_votes_count > 0;
  }

  return attributes.ideas_count > 0;
};

interface Props {
  phase: IPhaseData;
  view: Exclude<PhaseViewKey, 'build'>;
  children: ReactNode;
}

const ViewContent = ({ phase, view, children }: Props) => {
  const { formatMessage } = useIntl();
  const { data: project } = useProjectById(phase.relationships.project.data.id);
  const { data: appConfiguration } = useAppConfiguration();
  const { input_term: inputTerm } = phase.attributes;
  const onInsights = view === 'insights';
  const supportsMetrics =
    onInsights &&
    !['survey', 'information'].includes(phase.attributes.participation_method);
  const insightsQuery = usePhaseInsights({
    phaseId: phase.id,
    enabled: supportsMetrics,
  });
  const isPending =
    supportsMetrics &&
    (insightsQuery.isLoading || insightsQuery.isPlaceholderData);

  if (isPending) return <InsightsSkeleton />;

  const responses = {
    metrics: supportsMetrics
      ? insightsQuery.data?.data.attributes.metrics
      : undefined,
  };

  if (!isPhaseEmpty(phase, view, responses)) {
    return <>{children}</>;
  }

  const isDraft = project?.data.attributes.publication_status === 'draft';

  // The library's empty views: the notebook and one sentence on what the view is for.
  if (view === 'manage') {
    return (
      <ManageLayout side={<OfflineCollection phase={phase} />}>
        <EmptyState
          size="large"
          illustrated
          description={formatMessage(
            isDraft || !project
              ? messages.manageEmpty
              : messages.manageEmptyLive,
            { inputTerm }
          )}
        />
      </ManageLayout>
    );
  }

  const adminsExcluded =
    !!appConfiguration?.data.attributes.settings.core
      .exclude_admins_and_moderators_from_statistics;
  const onlyAdminActivity =
    (insightsQuery.data?.data.attributes
      .excluded_admin_and_moderator_participations ?? 0) > 0;
  // Only a phase with an end date can have participation after it.
  const lateEndAt =
    !onlyAdminActivity && hasParticipationOutsideDates(phase)
      ? phase.attributes.end_at
      : null;

  const emptyState = onlyAdminActivity ? (
    <EmptyState
      size="large"
      illustrated
      title={formatMessage(messages.insightsOnlyAdminActivity)}
      description={formatMessage(messages.insightsLeavesOutAdmins)}
    />
  ) : lateEndAt ? (
    <EmptyState
      size="large"
      illustrated
      title={formatMessage(messages.noParticipationInPhaseDates)}
      description={
        <LateParticipationDescription phase={phase} endAt={lateEndAt} />
      }
    />
  ) : isDraft ? (
    <EmptyState
      size="large"
      illustrated
      description={formatMessage(messages.insightsEmpty)}
    />
  ) : (
    <EmptyState
      size="large"
      illustrated
      title={formatMessage(messages.insightsNoActivity)}
      description={formatMessage(
        adminsExcluded
          ? messages.insightsCountsPhaseDatesWithoutAdmins
          : messages.insightsCountsPhaseDates
      )}
    />
  );

  return (
    <>
      <div className={styles.sidePanel}>
        {/* A survey has no Manage view, so Insights is the only place to
            import its paper forms, and that matters most before any
            response comes in online. */}
        {phase.attributes.participation_method === 'native_survey' ? (
          <div className={styles.sideActions}>
            <OfflineFormsButton
              projectId={phase.relationships.project.data.id}
              phaseId={phase.id}
              participationMethod="native_survey"
              label={formatMessage(inputManagerMessages.importPaperForm)}
              cardIcon="upload-16"
            />
          </div>
        ) : (
          <EmptyState size="small" illustrated />
        )}
      </div>
      <div className={styles.main}>{emptyState}</div>
    </>
  );
};

export default ViewContent;
