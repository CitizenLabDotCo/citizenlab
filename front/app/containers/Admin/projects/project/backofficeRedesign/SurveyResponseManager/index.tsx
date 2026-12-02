import React, { useState } from 'react';

import DesignSystemEmptyState from 'design-system/EmptyState';
import Text from 'design-system/Text';

import useCustomFields from 'api/custom_fields/useCustomFields';
import useIdeas from 'api/ideas/useIdeas';
import useIdeasFilterCounts from 'api/ideas_filter_counts/useIdeasFilterCounts';
import { IPhaseData } from 'api/phases/types';
import { IProjectData } from 'api/projects/types';
import { downloadSurveyResults } from 'api/survey_results/utils';

import useLocale from 'hooks/useLocale';
import useLocalize from 'hooks/useLocalize';

import { useIntl } from 'utils/cl-intl';
import { getPageNumberFromUrl } from 'utils/paginationUtils';

import FilterMenu from '../InputManager/FilterMenu';
import FilterChips from '../InputManager/FilterMenu/FilterChips';
import useChannelCategory from '../InputManager/FilterMenu/useChannelCategory';
import SearchToggle from '../InputManager/SearchToggle';
import Card from '../InputManager/SideColumn/Card';
import useManagerParams from '../InputManager/useManagerParams';
import usePanelNavigation from '../InputManager/usePanelNavigation';
import EmptySideColumn from '../Phase/EmptySideColumn';
import EmptyState from '../Phase/EmptyState';
import ListLoadError from '../Phase/ListLoadError';
import ManageLayout from '../Phase/ManageLayout';
import SetupCard from '../ProjectSetupPanel/SetupCard';
import ListRowsSkeleton from '../WorkspaceSkeleton/ListRowsSkeleton';
import ManageSkeleton from '../WorkspaceSkeleton/ManageSkeleton';

import { columnQuestions, initialColumns, panelQuestions } from './answers';
import messages from './messages';
import ResponsePanel from './ResponsePanel';
import ResponseTable from './ResponseTable';
import styles from './SurveyResponseManager.module.css';
import 'design-system/tokens.css';

const PAGE_SIZE = 20;

interface Props {
  project: IProjectData;
  phase: IPhaseData;
}

// The Manage view of a native survey: its responses, searchable by their answers.
const SurveyResponseManager = ({ project, phase }: Props) => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const locale = useLocale();
  const {
    filters,
    page,
    sort,
    searchTerm,
    selectedIdeaId,
    setFilters,
    clearFilters,
    setSort,
    setPage,
    setSearchTerm,
    setSelectedIdeaId,
  } = useManagerParams(phase.id);

  // Survey responses belong to the phase they were given in, not to later phases.
  const scope = {
    projects: [project.id],
    phase: phase.id,
    transitive: false,
    survey_responses: true,
  };
  const filterParameters = {
    ...scope,
    search: searchTerm,
    channels: filters.channels,
  };
  const listParameters = { ...filterParameters, sort, 'page[size]': PAGE_SIZE };

  const {
    data: responses,
    isPlaceholderData: isChangingList,
    isError,
    refetch,
  } = useIdeas({ ...listParameters, 'page[number]': page });
  const { data: phaseCounts } = useIdeasFilterCounts(scope);
  const { data: filteredCounts } = useIdeasFilterCounts(filterParameters);
  const { data: fields } = useCustomFields({
    projectId: project.id,
    phaseId: phase.id,
  });

  const [chosenColumns, setChosenColumns] = useState<string[] | null>(null);
  const questions = columnQuestions(fields ?? []);
  const columns = chosenColumns ?? initialColumns(fields ?? []);

  const pageResponses = responses?.data ?? [];
  const lastPage =
    (responses && getPageNumberFromUrl(responses.links.last)) || 1;
  const phaseTotal = phaseCounts?.data.attributes.total;
  const filteredTotal = filteredCounts?.data.attributes.total;
  // The channel counts follow the search, but not the channel filter itself.
  const channelCategory = useChannelCategory({
    selected: filters.channels,
    onChange: (channels) => setFilters({ channels }),
    counts: filteredCounts?.data.attributes.channel,
  });
  const categories = [channelCategory];
  const isFiltered = !!searchTerm || filters.channels.length > 0;

  const navigation = usePanelNavigation({
    openIdeaId: selectedIdeaId,
    pageIdeas: pageResponses,
    listParameters,
    page,
    pageSize: PAGE_SIZE,
    lastPage,
    total: filteredTotal,
    onOpen: setSelectedIdeaId,
    onChangePage: setPage,
  });

  if (phaseTotal === undefined && !isFiltered && !isError) {
    return <ManageSkeleton />;
  }

  if (phaseTotal === 0 && !isFiltered) {
    return (
      <ManageLayout side={<EmptySideColumn />}>
        <DesignSystemEmptyState context="panel" illustration="large">
          {formatMessage(messages.manageEmpty)}
        </DesignSystemEmptyState>
      </ManageLayout>
    );
  }

  return (
    <ManageLayout
      side={
        <Card fillHeight>
          <SetupCard
            id="export-responses"
            title={formatMessage(messages.exportResponses)}
            behaviour={{
              kind: 'action',
              icon: 'download-16',
              onClick: () => downloadSurveyResults(locale, phase),
            }}
          />
        </Card>
      }
    >
      <div className={styles.toolbar}>
        <Text variant="title" tone="primary">
          {filteredTotal !== undefined &&
            formatMessage(messages.responseCount, { count: filteredTotal })}
        </Text>
        <div className={styles.display}>
          <SearchToggle
            label={formatMessage(messages.searchResponses)}
            searchTerm={searchTerm}
            onChange={setSearchTerm}
            resultCount={filteredTotal ?? 0}
          />
          <FilterMenu categories={categories} onClearAll={clearFilters} />
        </div>
      </div>
      <FilterChips
        categories={categories}
        count={
          filteredTotal !== undefined
            ? formatMessage(messages.responseCount, { count: filteredTotal })
            : undefined
        }
        onClearAll={clearFilters}
      />
      {isError ? (
        <ListLoadError onRetry={() => refetch()} />
      ) : !responses ? (
        <ListRowsSkeleton />
      ) : pageResponses.length === 0 ? (
        <EmptyState
          size="small"
          description={formatMessage(messages.noMatchingResponses)}
        />
      ) : (
        <div className={isChangingList ? styles.dimmed : undefined}>
          <ResponseTable
            responses={pageResponses}
            questions={questions}
            columns={columns}
            onChangeColumns={setChosenColumns}
            sort={sort}
            onSort={setSort}
            openResponseId={selectedIdeaId}
            onOpen={setSelectedIdeaId}
            currentPage={page}
            lastPage={lastPage}
            onChangePage={setPage}
          />
        </div>
      )}
      <ResponsePanel
        responseId={selectedIdeaId}
        questions={panelQuestions(fields ?? [])}
        context={localize(phase.attributes.title_multiloc)}
        navigation={navigation}
        onClose={() => setSelectedIdeaId(undefined)}
      />
    </ManageLayout>
  );
};

export default SurveyResponseManager;
