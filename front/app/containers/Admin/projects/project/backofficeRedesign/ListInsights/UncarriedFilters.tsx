import React from 'react';

import Banner from 'design-system/Banner';

import { IPhaseData } from 'api/phases/types';

import { useIntl } from 'utils/cl-intl';

import askAiMessages from '../InputManager/AskAi/messages';
import useFilterCategories from '../InputManager/FilterMenu/useFilterCategories';
import useManagerParams from '../InputManager/useManagerParams';

import BackToListButton from './BackToListButton';
import { activeFilterLabels } from './listInsights';
import messages from './messages';
import useListInsightsNavigation from './useListInsightsNavigation';
import 'design-system/tokens.css';

interface Props {
  phase: IPhaseData;
}

// Insights of an ideas, proposals or voting phase are not worked out per input,
// so the list's filters can't narrow them. The note says so instead of
// dropping the filters without a word.
const UncarriedFilters = ({ phase }: Props) => {
  const { formatMessage } = useIntl();
  const { filters, searchTerm, setFilters } = useManagerParams(phase.id);
  const categories = useFilterCategories({
    type:
      phase.attributes.participation_method === 'proposals'
        ? 'ProjectProposals'
        : 'ProjectIdeas',
    projectId: phase.relationships.project.data.id,
    phase,
    filters,
    setFilters,
    counts: undefined,
    // Only the filters that are on are named here.
    hasAiAnalysis: true,
  });
  const { backToList } = useListInsightsNavigation(phase);

  const labels = [
    ...activeFilterLabels(categories),
    ...(searchTerm
      ? [formatMessage(messages.searchFilter, { term: searchTerm })]
      : []),
    ...(filters.ids.length > 0
      ? [
          formatMessage(askAiMessages.citedFilter, {
            count: filters.ids.length,
          }),
        ]
      : []),
  ];

  return (
    <Banner
      tone="neutral"
      action={backToList && <BackToListButton onPress={backToList} />}
    >
      {formatMessage(messages.filtersNotApplied, {
        filters: labels.join(' · '),
      })}
    </Banner>
  );
};

export default UncarriedFilters;
