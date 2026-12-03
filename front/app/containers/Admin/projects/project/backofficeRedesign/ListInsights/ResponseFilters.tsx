import React from 'react';

import Banner from 'design-system/Banner';

import { IPhaseData } from 'api/phases/types';
import useSurveyResults from 'api/survey_results/useSurveyResults';

import { useIntl } from 'utils/cl-intl';

import askAiMessages from '../InputManager/AskAi/messages';
import FilterChips from '../InputManager/FilterMenu/FilterChips';
import useManagerParams from '../InputManager/useManagerParams';
import useTagOptions from '../InputManager/useTagOptions';
import surveyMessages from '../SurveyResponseManager/messages';
import useResponseFilterCategories from '../SurveyResponseManager/useResponseFilterCategories';

import BackToListButton from './BackToListButton';
import { responseResultsFilters } from './listInsights';
import styles from './ListInsights.module.css';
import messages from './messages';
import useListInsightsNavigation from './useListInsightsNavigation';
import 'design-system/tokens.css';

interface Props {
  phase: IPhaseData;
}

// A survey's Insights narrowed to the responses of the list it was opened
// from. The chips change the filters in place, like they do on the list.
const ResponseFilters = ({ phase }: Props) => {
  const { formatMessage } = useIntl();
  const { filters, searchTerm, setFilters, setSearchTerm, clearFilters } =
    useManagerParams(phase.id);
  const resultsFilters = responseResultsFilters(filters, searchTerm);
  const tagOptions = useTagOptions(phase.relationships.project.data.id);
  const categories = useResponseFilterCategories({
    tagOptions,
    filters,
    setFilters,
  });
  const { data: results } = useSurveyResults({
    phaseId: phase.id,
    filterLogicIds: [],
    filters: resultsFilters,
  });
  const { backToList } = useListInsightsNavigation(phase);

  if (!resultsFilters) return null;

  const total = results?.data.attributes.totalSubmissions;

  return (
    <div className={styles.filters}>
      {total !== undefined && (
        <Banner
          tone="info"
          action={backToList && <BackToListButton onPress={backToList} />}
        >
          {formatMessage(messages.showingListedResponses, { count: total })}
        </Banner>
      )}
      <FilterChips
        categories={categories}
        count={
          total !== undefined
            ? formatMessage(surveyMessages.responseCount, { count: total })
            : undefined
        }
        search={
          searchTerm
            ? {
                label: formatMessage(messages.searchFilter, {
                  term: searchTerm,
                }),
                onRemove: () => setSearchTerm(null),
              }
            : undefined
        }
        cited={
          filters.ids.length > 0
            ? {
                label: formatMessage(askAiMessages.citedFilter, {
                  count: filters.ids.length,
                }),
                onRemove: () => setFilters({ ids: [] }),
              }
            : undefined
        }
        onClearAll={clearFilters}
      />
    </div>
  );
};

export default ResponseFilters;
