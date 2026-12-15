import React from 'react';

import useAnalysis from 'api/analyses/useAnalysis';
import usePhase from 'api/phases/usePhase';

import FullPageSpinner from 'components/UI/FullPageSpinner';

import Navigate from 'utils/cl-router/Navigate';
import { useParams, useSearch } from 'utils/router';

import usePhaseViews from '../Phase/usePhaseViews';

import { pickView } from './pickView';

/**
 * Takes links to the AI analysis screen (bookmarks, links in summaries and
 * reports) to the place its work happens in the redesigned back office: the
 * phase's Manage view, where Ask AI and Auto-tag are, or its Insights.
 */
const AnalysisRedirect = () => {
  const { projectId, analysisId } = useParams({
    from: '/$locale/admin/projects/$projectId/analysis/$analysisId',
  });
  const { phase_id, selected_input_id } = useSearch({
    from: '/$locale/admin/projects/$projectId/analysis/$analysisId',
  });

  const { data: analysis, isLoading: isLoadingAnalysis } =
    useAnalysis(analysisId);
  const phaseId = phase_id || analysis?.data.relationships.phase?.data?.id;
  const { data: phase, isLoading: isLoadingPhase } = usePhase(phaseId);
  const views = usePhaseViews(phase?.data);

  if (isLoadingAnalysis || isLoadingPhase) return <FullPageSpinner />;

  // The community monitor has no Manage view: its summaries live on its own page.
  if (
    phase?.data.attributes.participation_method ===
      'community_monitor_survey' ||
    analysis?.data.attributes.participation_method ===
      'community_monitor_survey'
  ) {
    return <Navigate to="/admin/community-monitor/live-monitor" replace />;
  }

  const view = pickView(views, {
    perQuestion: !!analysis?.data.relationships.main_custom_field?.data,
    selectedInputId: selected_input_id,
  });

  if (!phaseId || !view) {
    return (
      <Navigate
        to="/admin/projects/$projectId"
        params={{ projectId }}
        replace
      />
    );
  }

  return (
    <Navigate
      to={view.to}
      params={{ projectId, phaseId }}
      search={
        view.key === 'manage' && selected_input_id
          ? { selected_idea_id: selected_input_id }
          : {}
      }
      replace
    />
  );
};

export default AnalysisRedirect;
