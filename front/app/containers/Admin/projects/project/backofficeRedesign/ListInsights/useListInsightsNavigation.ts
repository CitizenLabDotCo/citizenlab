import { useRouter } from '@tanstack/react-router';

import { IPhaseData } from 'api/phases/types';

import useLocale from 'hooks/useLocale';

import clHistory from 'utils/cl-router/history';

import usePhaseViews, { PhaseView } from '../Phase/usePhaseViews';

import { listFilterSearch } from './listInsights';

/**
 * Moves between a phase's list of inputs and its Insights, taking the list's
 * filters along in the search params. Each is left out when the phase has no
 * such view, or isn't loaded yet.
 */
const useListInsightsNavigation = (phase: IPhaseData | undefined) => {
  const router = useRouter();
  const locale = useLocale();
  const views = usePhaseViews(phase);
  const insights = views.find((view) => view.key === 'insights');
  const manage = views.find((view) => view.key === 'manage');

  if (!phase) return { openInsights: undefined, backToList: undefined };

  const pathname = (view: PhaseView) =>
    router.buildLocation({
      to: `/$locale${view.to}` as const,
      params: {
        locale,
        projectId: phase.relationships.project.data.id,
        phaseId: phase.id,
      },
    }).pathname;

  return {
    openInsights:
      insights &&
      (() =>
        clHistory.push({
          pathname: pathname(insights),
          search: listFilterSearch(window.location.search),
        })),
    backToList:
      manage &&
      (() =>
        clHistory.push({
          pathname: pathname(manage),
          search: window.location.search,
        })),
  };
};

export default useListInsightsNavigation;
