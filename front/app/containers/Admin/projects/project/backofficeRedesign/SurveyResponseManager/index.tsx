import React, { useState } from 'react';

import ActionStatus from 'design-system/ActionStatus';
import DesignSystemEmptyState from 'design-system/EmptyState';
import Text from 'design-system/Text';

import useCustomFields from 'api/custom_fields/useCustomFields';
import useIdeas from 'api/ideas/useIdeas';
import useIdeasFilterCounts from 'api/ideas_filter_counts/useIdeasFilterCounts';
import { IPhaseData } from 'api/phases/types';
import { IProjectData } from 'api/projects/types';
import { downloadSurveyResults } from 'api/survey_results/utils';

import useFeatureFlag from 'hooks/useFeatureFlag';
import useLocale from 'hooks/useLocale';
import useLocalize from 'hooks/useLocalize';

import { useIntl } from 'utils/cl-intl';
import { getPageNumberFromUrl } from 'utils/paginationUtils';

import AskAiBar from '../InputManager/AskAi/AskAiBar';
import AskAiPanel from '../InputManager/AskAi/AskAiPanel';
import askAiMessages from '../InputManager/AskAi/messages';
import useAskAi from '../InputManager/AskAi/useAskAi';
import useAskAiAvailable from '../InputManager/AskAi/useAskAiAvailable';
import useBatchFeedback from '../InputManager/BatchBar/useBatchFeedback';
import FilterMenu from '../InputManager/FilterMenu';
import FilterChips from '../InputManager/FilterMenu/FilterChips';
import inputManagerMessages from '../InputManager/messages';
import SearchToggle from '../InputManager/SearchToggle';
import Card from '../InputManager/SideColumn/Card';
import tagSuggestionMessages from '../InputManager/TagSuggestions/messages';
import TagSuggestionsModal from '../InputManager/TagSuggestions/TagSuggestionsModal';
import useManagerParams from '../InputManager/useManagerParams';
import usePanelNavigation from '../InputManager/usePanelNavigation';
import useSelection from '../InputManager/useSelection';
import useTagOptions from '../InputManager/useTagOptions';
import listInsightsMessages from '../ListInsights/messages';
import useListInsightsNavigation from '../ListInsights/useListInsightsNavigation';
import EmptyState from '../Phase/EmptyState';
import ListLoadError from '../Phase/ListLoadError';
import ManageLayout from '../Phase/ManageLayout';
import SetupCard from '../ProjectSetupPanel/SetupCard';
import ReviewStatCard from '../ReviewQueue/ReviewStatCard';
import ReviewView from '../ReviewQueue/ReviewView';
import useReviewQueue from '../ReviewQueue/useReviewQueue';
import ListRowsSkeleton from '../WorkspaceSkeleton/ListRowsSkeleton';
import ManageSkeleton from '../WorkspaceSkeleton/ManageSkeleton';

import AddResponseModal from './AddResponseModal';
import { columnQuestions, initialColumns, panelQuestions } from './answers';
import CitedResponse from './CitedResponse';
import messages from './messages';
import ResponseBatchBar from './ResponseBatchBar';
import ResponsePanel from './ResponsePanel';
import ResponseTable from './ResponseTable';
import styles from './SurveyResponseManager.module.css';
import usePendingDelete from './usePendingDelete';
import useResponseFilterCategories from './useResponseFilterCategories';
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
    showOnly,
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
    input_topics: filters.topics,
    likely_spam: filters.likelySpam || undefined,
    ideas: filters.ids.length > 0 ? filters.ids : undefined,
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
  const [addOpened, setAddOpened] = useState(false);
  const [suggestingTags, setSuggestingTags] = useState(false);
  const analysisEnabled = useFeatureFlag({ name: 'analysis' });
  const askAiAvailable = useAskAiAvailable();
  const askAi = useAskAi();
  const reviewQueue = useReviewQueue(phase);
  const reviewView = reviewQueue.isOpen && (
    <ReviewView
      phase={phase}
      items={reviewQueue.items}
      onClose={reviewQueue.close}
    />
  );
  const { openInsights } = useListInsightsNavigation(phase);
  const questions = columnQuestions(fields ?? []);
  const columns = chosenColumns ?? initialColumns(fields ?? []);

  const { feedback, setFeedback, dismiss } = useBatchFeedback();
  const pendingDelete = usePendingDelete({
    onDeleted: () => {
      // The last page can be emptied by the delete.
      if (pageResponses.length === 0) setPage(Math.max(1, page - 1));
    },
    onFailed: (ids) =>
      setFeedback({
        state: 'failed',
        message: formatMessage(inputManagerMessages.batchDeleteFailed, {
          failed: ids.length,
          total: ids.length,
        }),
      }),
  });

  // Deleted responses leave the list at once, before the delete is sent.
  const pageResponses = (responses?.data ?? []).filter(
    (response) => !pendingDelete.hiddenIds.has(response.id)
  );
  const lastPage =
    (responses && getPageNumberFromUrl(responses.links.last)) || 1;
  const phaseTotal = phaseCounts?.data.attributes.total;
  const filteredTotal = filteredCounts?.data.attributes.total;
  const tagOptions = useTagOptions(project.id);
  const tagLabels = new Map(
    tagOptions.map((option) => [option.value, option.label])
  );
  const categories = useResponseFilterCategories({
    tagOptions,
    filters,
    setFilters,
    counts: filteredCounts?.data.attributes,
  });
  const isFiltered =
    !!searchTerm ||
    filters.channels.length > 0 ||
    filters.topics.length > 0 ||
    !!filters.likelySpam ||
    filters.ids.length > 0;

  const selection = useSelection(pageResponses, filterParameters);
  const selectedIds = selection.selectedIds.filter(
    (id) => !pendingDelete.hiddenIds.has(id)
  );
  // A selection across pages holds ids of responses that are not loaded.
  const canMarkNotSpam =
    !!filters.likelySpam ||
    pageResponses.some(
      (response) =>
        selectedIds.includes(response.id) && response.attributes.likely_spam
    );

  const openPanel = (responseId: string) => {
    selection.clear();
    setSelectedIdeaId(responseId);
  };

  const deleteResponses = (responseIds: string[]) => {
    pendingDelete.schedule(responseIds);
    selection.deselect(responseIds);
    if (selectedIdeaId && responseIds.includes(selectedIdeaId)) {
      setSelectedIdeaId(undefined);
    }
  };

  const navigation = usePanelNavigation({
    openIdeaId: selectedIdeaId,
    pageIdeas: pageResponses,
    listParameters,
    page,
    pageSize: PAGE_SIZE,
    lastPage,
    total: filteredTotal,
    onOpen: openPanel,
    onChangePage: setPage,
  });

  const addResponseCard = (
    <SetupCard
      id="add-response"
      title={formatMessage(messages.addResponse)}
      behaviour={{
        kind: 'action',
        icon: 'plus-16',
        onClick: () => setAddOpened(true),
      }}
    />
  );
  const addResponseModal = addOpened && (
    <AddResponseModal
      phaseId={phase.id}
      questions={panelQuestions(fields ?? [])}
      onClose={() => setAddOpened(false)}
      onAdded={(responseId) => {
        setAddOpened(false);
        setPage(1);
        openPanel(responseId);
      }}
    />
  );

  if (phaseTotal === undefined && !isFiltered && !isError) {
    return <ManageSkeleton />;
  }

  if (phaseTotal === 0 && !isFiltered) {
    return (
      <ManageLayout
        side={
          <>
            <ReviewStatCard queue={reviewQueue} />
            <Card fillHeight>{addResponseCard}</Card>
          </>
        }
        cover={reviewView}
      >
        <DesignSystemEmptyState context="panel" illustration="large">
          {formatMessage(messages.manageEmpty)}
        </DesignSystemEmptyState>
        {addResponseModal}
      </ManageLayout>
    );
  }

  return (
    <ManageLayout
      side={
        <>
          <ReviewStatCard queue={reviewQueue} />
          <Card fillHeight>
            {addResponseCard}
            <SetupCard
              id="export-responses"
              title={formatMessage(messages.exportResponses)}
              behaviour={{
                kind: 'action',
                icon: 'download-16',
                onClick: () => downloadSurveyResults(locale, phase),
              }}
            />
            {openInsights && (
              <SetupCard
                id="open-in-insights"
                title={formatMessage(listInsightsMessages.openInInsights)}
                behaviour={{
                  kind: 'action',
                  icon: 'file-chart-column-16',
                  onClick: openInsights,
                }}
              />
            )}
            {analysisEnabled && (
              <SetupCard
                id="suggest-tags"
                title={formatMessage(tagSuggestionMessages.suggestTags)}
                behaviour={{
                  kind: 'action',
                  icon: 'sparkles-16',
                  onClick: () => setSuggestingTags(true),
                }}
              />
            )}
          </Card>
        </>
      }
      cover={reviewView}
      aside={
        askAiAvailable &&
        askAi.state.visibility === 'open' && (
          <AskAiPanel
            phaseId={phase.id}
            phaseTitle={localize(phase.attributes.title_multiloc)}
            askAi={askAi}
            scopeSources={{
              listFilters: filterParameters,
              allFilters: scope,
              selectedIds,
            }}
            listedCount={filteredTotal}
            allCount={phaseTotal}
            isFiltered={isFiltered}
            countLabel={(count) =>
              formatMessage(messages.responseCount, { count })
            }
            renderInput={(responseId) => (
              <CitedResponse
                responseId={responseId}
                questions={panelQuestions(fields ?? [])}
              />
            )}
            onManageInput={openPanel}
            onShowInputs={showOnly}
          />
        )
      }
      asideWidth={askAi.width}
      isAsideExpanded={askAi.state.isExpanded}
      footer={askAiAvailable && <AskAiBar phaseId={phase.id} askAi={askAi} />}
    >
      <div className={styles.toolbar}>
        {pendingDelete.pendingIds.length > 0 ? (
          <ActionStatus
            state="done"
            message={formatMessage(inputManagerMessages.batchDeletedDone, {
              inputTerm: 'response',
              count: pendingDelete.pendingIds.length,
            })}
            action={{
              label: formatMessage(messages.undo),
              onPress: pendingDelete.undo,
            }}
            onDismiss={pendingDelete.commit}
          />
        ) : feedback ? (
          <ActionStatus
            state={feedback.state}
            message={feedback.message}
            onDismiss={dismiss}
          />
        ) : selectedIds.length > 0 ? (
          <ResponseBatchBar
            projectId={project.id}
            responseIds={selectedIds}
            onClear={selection.clear}
            onDelete={deleteResponses}
            canMarkNotSpam={canMarkNotSpam}
            onFeedback={setFeedback}
            selectAllFailed={selection.selectAllFailed}
            onTagsChanged={(responseIds) => {
              // Changed tags can take responses off a list filtered on tags.
              if (filters.topics.length > 0) selection.deselect(responseIds);
            }}
          />
        ) : (
          <Text variant="title" tone="primary">
            {filteredTotal !== undefined &&
              formatMessage(messages.responseCount, { count: filteredTotal })}
          </Text>
        )}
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
            tagLabels={tagLabels}
            onChangeColumns={setChosenColumns}
            sort={sort}
            onSort={setSort}
            selectedIds={new Set(selectedIds)}
            onSelectOnPage={selection.selectOnPage}
            total={filteredTotal}
            onSelectAll={selection.selectAll}
            onClearSelection={selection.clear}
            openResponseId={selectedIdeaId}
            onOpen={openPanel}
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
        onDelete={(responseId) => deleteResponses([responseId])}
      />
      {addResponseModal}
      {suggestingTags && filteredTotal !== undefined && (
        <TagSuggestionsModal
          phaseId={phase.id}
          filters={filterParameters}
          listedCount={filteredTotal}
          countLabel={(count) =>
            formatMessage(messages.responseCount, { count })
          }
          tagLabels={tagLabels}
          onClose={() => setSuggestingTags(false)}
        />
      )}
    </ManageLayout>
  );
};

export default SurveyResponseManager;
