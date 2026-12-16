import React, { useRef, useState } from 'react';

import { useQueryClient } from '@tanstack/react-query';

import ActionStatus from 'design-system/ActionStatus';
import Divider from 'design-system/Divider';
import DesignSystemEmptyState from 'design-system/EmptyState';
import IconButton from 'design-system/IconButton';

import useCustomFields from 'api/custom_fields/useCustomFields';
import useIdeasFilterCounts from 'api/ideas_filter_counts/useIdeasFilterCounts';
import { IPhaseData } from 'api/phases/types';
import { IProjectData } from 'api/projects/types';
import { downloadSurveyResults } from 'api/survey_results/utils';

import useLocale from 'hooks/useLocale';
import useLocalize from 'hooks/useLocalize';

import { useIntl } from 'utils/cl-intl';

import AskAiPanel from '../InputManager/AskAi/AskAiPanel';
import AskAiStrip from '../InputManager/AskAi/AskAiStrip';
import askAiMessages from '../InputManager/AskAi/messages';
import useAiPlan from '../InputManager/AskAi/useAiPlan';
import useAskAi from '../InputManager/AskAi/useAskAi';
import AutoTag from '../InputManager/AutoTag';
import autoTagMessages from '../InputManager/AutoTag/messages';
import useBatchFeedback from '../InputManager/BatchBar/useBatchFeedback';
import { isChannelOn } from '../InputManager/channels';
import ChannelsCard from '../InputManager/Channels/ChannelsCard';
import FilterMenu from '../InputManager/FilterMenu';
import FilterChips from '../InputManager/FilterMenu/FilterChips';
import { publishedSince } from '../InputManager/inputDate';
import inputManagerMessages from '../InputManager/messages';
import SearchToggle from '../InputManager/SearchToggle';
import Card from '../InputManager/SideColumn/Card';
import OfflineFormsButton from '../InputManager/SideColumn/OfflineFormsButton';
import useAutoTagLabels from '../InputManager/useAutoTagLabels';
import useInputDateCounts from '../InputManager/useInputDateCounts';
import useListedIdeas from '../InputManager/useListedIdeas';
import useListNavigation from '../InputManager/useListNavigation';
import useManagerParams from '../InputManager/useManagerParams';
import useSelection from '../InputManager/useSelection';
import { useFoldTimeline } from '../ParticipationPanelContext';
import EmptyState from '../Phase/EmptyState';
import ListLoadError from '../Phase/ListLoadError';
import ManageLayout from '../Phase/ManageLayout';
import SetupCard from '../ProjectSetupPanel/SetupCard';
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
import ResponseStats from './ResponseStats';
import ResponseTable from './ResponseTable';
import sendResponseDelete from './sendResponseDelete';
import styles from './SurveyResponseManager.module.css';
import useResponseFilterCategories from './useResponseFilterCategories';
import 'design-system/tokens.css';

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
    sort,
    searchTerm,
    selectedIdeaId,
    setFilters,
    clearFilters,
    showOnly,
    setSort,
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
    auto_tags: filters.autoTags,
    likely_spam: filters.likelySpam || undefined,
    published_at_from: filters.inputDate && publishedSince(filters.inputDate),
    ideas: filters.ids.length > 0 ? filters.ids : undefined,
  };
  const {
    ideas: responses,
    isChanging: isChangingList,
    isError,
    refetch,
    hasMore,
    isLoadingMore,
    loadMore,
  } = useListedIdeas({ ...filterParameters, sort });
  const { data: phaseCounts } = useIdeasFilterCounts(scope);
  const { data: filteredCounts } = useIdeasFilterCounts(filterParameters);
  const inputDateCounts = useInputDateCounts(scope);
  const { data: fields } = useCustomFields({
    projectId: project.id,
    phaseId: phase.id,
  });

  const [chosenColumns, setChosenColumns] = useState<string[] | null>(null);
  const [addOpened, setAddOpened] = useState(false);
  const aiPlan = useAiPlan();
  const askAi = useAskAi(phase.id);
  const foldTimeline = useFoldTimeline();
  const reviewQueue = useReviewQueue(phase);
  const reviewView = reviewQueue.isOpen && (
    <ReviewView
      phase={phase}
      items={reviewQueue.items}
      onClose={reviewQueue.close}
    />
  );
  const questions = columnQuestions(fields ?? []);
  const columns = chosenColumns ?? initialColumns(fields ?? []);

  const toolbarRef = useRef<HTMLDivElement>(null);
  const { feedback, setFeedback, dismiss } = useBatchFeedback(toolbarRef);
  const queryClient = useQueryClient();
  const [isDeleting, setIsDeleting] = useState(false);

  const listedResponses = responses ?? [];
  const autoTagLabels = useAutoTagLabels(
    phase.id,
    listedResponses.map((response) => response.id),
    { enabled: columns.includes('autoTags') }
  );
  const phaseTotal = phaseCounts?.data.attributes.total;
  const filteredTotal = filteredCounts?.data.attributes.total;
  const categories = useResponseFilterCategories({
    phaseId: phase.id,
    filters,
    setFilters,
    counts: filteredCounts?.data.attributes,
    inputDateCounts,
  });
  const isFiltered =
    !!searchTerm ||
    filters.channels.length > 0 ||
    filters.autoTags.length > 0 ||
    !!filters.likelySpam ||
    !!filters.inputDate ||
    filters.ids.length > 0;

  const selection = useSelection(listedResponses, filterParameters);
  // Select all can hold ids of responses that are not loaded yet.
  const canMarkNotSpam =
    !!filters.likelySpam ||
    listedResponses.some(
      (response) =>
        selection.selectedIds.includes(response.id) &&
        response.attributes.likely_spam
    );

  const openPanel = (responseId: string) => {
    foldTimeline();
    selection.clear();
    setSelectedIdeaId(responseId);
  };

  // The delete controls are off while a delete runs, so this never drops a
  // confirmed delete.
  const deleteResponses = async (responseIds: string[]) => {
    if (isDeleting) return;

    const count = responseIds.length;
    setIsDeleting(true);

    // Closed now, not after the request: by then the manager may have moved
    // on to another response, whose panel must stay open.
    if (selectedIdeaId && responseIds.includes(selectedIdeaId)) {
      setSelectedIdeaId(undefined);
    }

    setFeedback({
      state: 'busy',
      message: formatMessage(inputManagerMessages.batchDeleting, {
        inputTerm: 'response',
        count,
      }),
    });

    const deleted = await sendResponseDelete(queryClient, responseIds);
    setIsDeleting(false);

    if (!deleted) {
      setFeedback({
        state: 'failed',
        message: formatMessage(inputManagerMessages.batchDeleteFailed, {
          failed: count,
          total: count,
        }),
      });
      return;
    }

    setFeedback({
      state: 'done',
      message: formatMessage(inputManagerMessages.batchDeletedDone, {
        inputTerm: 'response',
        count,
      }),
    });
    selection.deselect(responseIds);
  };

  const responseStats = (
    <ResponseStats total={phaseTotal} queue={reviewQueue} />
  );

  const navigation = useListNavigation({
    openIdeaId: selectedIdeaId,
    ideas: responses,
    total: filteredTotal,
    hasMore,
    loadMore,
    onOpen: openPanel,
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
      phase={phase}
      questions={panelQuestions(fields ?? [])}
      onClose={() => setAddOpened(false)}
      onAdded={(responseId) => {
        setAddOpened(false);
        openPanel(responseId);
      }}
    />
  );

  if (phaseTotal === undefined && !isFiltered && !isError) {
    return <ManageSkeleton listsInputs />;
  }

  if (phaseTotal === 0 && !isFiltered) {
    return (
      <ManageLayout
        side={
          <>
            {responseStats}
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
      listScrolls
      hasFloatingPanel={!!selectedIdeaId}
      side={
        <>
          {responseStats}
          <Card fillHeight>
            <AutoTag
              phase={phase}
              projectId={project.id}
              inputTerm="response"
              autoTagCounts={phaseCounts?.data.attributes.auto_tag_id}
              filters={filters}
              setFilters={setFilters}
              selectedIds={selection.selectedIds}
              listFilters={filterParameters}
              listedCount={filteredTotal}
              allCount={phaseTotal}
              disabledReason={
                aiPlan.hasAutoTag
                  ? undefined
                  : formatMessage(autoTagMessages.autoTagLocked)
              }
              isLocked={!aiPlan.hasAutoTag}
            />
            <ChannelsCard phase={phase} />
          </Card>
        </>
      }
      cover={reviewView}
      aside={
        aiPlan.hasAnalysis &&
        askAi.state.visibility === 'open' && (
          <AskAiPanel
            phaseId={phase.id}
            phaseTitle={localize(phase.attributes.title_multiloc)}
            askAi={askAi}
            scopeSources={{
              listFilters: filterParameters,
              allFilters: scope,
              selectedIds: selection.selectedIds,
            }}
            listedCount={filteredTotal}
            allCount={phaseTotal}
            isFiltered={isFiltered}
            countLabel={(count) =>
              formatMessage(messages.responseCount, { count })
            }
            inputTerm="response"
            canAsk={aiPlan.hasQuestions}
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
      footer={
        <AskAiStrip
          projectId={project.id}
          phaseId={phase.id}
          askAi={askAi}
          canAsk={aiPlan.hasQuestions}
          disabledReason={
            aiPlan.hasAnalysis
              ? undefined
              : formatMessage(askAiMessages.analysisLocked)
          }
          isLocked={!aiPlan.hasAnalysis}
        />
      }
    >
      <div className={styles.toolbar} ref={toolbarRef}>
        {feedback ? (
          <ActionStatus
            state={feedback.state}
            message={feedback.message}
            onDismiss={dismiss}
          />
        ) : selection.selectedIds.length > 0 ? (
          <ResponseBatchBar
            responseIds={selection.selectedIds}
            onClear={selection.clear}
            onDelete={deleteResponses}
            canMarkNotSpam={canMarkNotSpam}
            onFeedback={setFeedback}
            selectAllFailed={selection.selectAllFailed}
          />
        ) : (
          <span className={styles.count}>
            {filteredTotal !== undefined &&
              formatMessage(messages.responseCount, { count: filteredTotal })}
          </span>
        )}
        {/* Ticked rows hide the search, the filters and the actions: the
            batch actions take their place. */}
        {(selection.selectedIds.length === 0 || !!feedback) && (
          <div className={styles.display}>
            <SearchToggle
              label={formatMessage(messages.searchResponses)}
              searchTerm={searchTerm}
              onChange={setSearchTerm}
              resultCount={filteredTotal ?? 0}
            />
            <FilterMenu
              categories={categories}
              formatCount={(count) =>
                formatMessage(messages.responseCount, { count })
              }
            />
            <span className={styles.divider}>
              <Divider orientation="vertical" />
            </span>
            <OfflineFormsButton
              phase={phase}
              label={formatMessage(
                isChannelOn(phase, 'paper')
                  ? inputManagerMessages.importPaperForm
                  : inputManagerMessages.importSpreadsheet
              )}
              trigger="toolbar"
            />
            <IconButton
              variant="bordered"
              size={32}
              icon="download-16"
              aria-label={formatMessage(messages.exportResponses)}
              onPress={() => downloadSurveyResults(locale, phase)}
            />
            <IconButton
              variant="bordered"
              size={32}
              icon="plus-16"
              aria-label={formatMessage(messages.addResponse)}
              onPress={() => setAddOpened(true)}
            />
          </div>
        )}
      </div>
      <FilterChips
        categories={categories}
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
      ) : listedResponses.length === 0 ? (
        <EmptyState
          size="small"
          description={formatMessage(messages.noMatchingResponses)}
        />
      ) : (
        <div className={isChangingList ? styles.changing : styles.list}>
          <ResponseTable
            responses={listedResponses}
            questions={questions}
            columns={columns}
            onChangeColumns={setChosenColumns}
            sort={sort}
            onSort={setSort}
            selectedIds={new Set(selection.selectedIds)}
            onSelectShown={selection.selectShown}
            total={filteredTotal}
            onSelectAll={selection.selectAll}
            onClearSelection={selection.clear}
            openResponseId={selectedIdeaId}
            onOpen={openPanel}
            onLoadMore={loadMore}
            isLoadingMore={isLoadingMore}
            autoTagLabels={autoTagLabels}
          />
        </div>
      )}
      <ResponsePanel
        responseId={selectedIdeaId}
        phaseId={phase.id}
        questions={panelQuestions(fields ?? [])}
        context={localize(phase.attributes.title_multiloc)}
        navigation={navigation}
        onClose={() => setSelectedIdeaId(undefined)}
        onDelete={(responseId) => deleteResponses([responseId])}
        isDeleting={isDeleting}
      />
      {addResponseModal}
    </ManageLayout>
  );
};

export default SurveyResponseManager;
