import React, { lazy, Suspense, useState } from 'react';

import Spinner from 'design-system/Spinner';

import useIdeas from 'api/ideas/useIdeas';
import useIdeasFilterCounts from 'api/ideas_filter_counts/useIdeasFilterCounts';
import useInputTopics from 'api/input_topics/useInputTopics';
import usePhaseAutoTags from 'api/phase_auto_tags/usePhaseAutoTags';
import { IPhaseData } from 'api/phases/types';
import usePhases from 'api/phases/usePhases';
import { IProjectData } from 'api/projects/types';

import useLocalize from 'hooks/useLocalize';

import { ManagerType } from 'components/admin/PostManager';

import { useIntl } from 'utils/cl-intl';

import {
  useFoldTimeline,
  useParticipationPanel,
} from '../ParticipationPanelContext';
import ListLoadError from '../Phase/ListLoadError';
import ManageLayout from '../Phase/ManageLayout';
import ReviewStat from '../ReviewQueue/ReviewStat';
import ReviewView from '../ReviewQueue/ReviewView';
import useReviewQueue from '../ReviewQueue/useReviewQueue';
import ListRowsSkeleton from '../WorkspaceSkeleton/ListRowsSkeleton';
import ManageSkeleton from '../WorkspaceSkeleton/ManageSkeleton';

import AskAiPanel from './AskAi/AskAiPanel';
import AskAiStrip from './AskAi/AskAiStrip';
import CitedIdea from './AskAi/CitedIdea';
import askAiMessages from './AskAi/messages';
import useAiPlan from './AskAi/useAiPlan';
import useAskAi from './AskAi/useAskAi';
import useTopTag from './AskAi/useTopTag';
import AutoTag from './AutoTag';
import autoTagMessages from './AutoTag/messages';
import { BatchAttribute } from './BatchBar/useBatchActions';
import { ColumnKey, getColumns } from './columns';
import EditInputModal from './EditInputModal';
import EmptyState from './EmptyState';
import ExportButton from './ExportButton';
import FilterChips from './FilterMenu/FilterChips';
import useFilterCategories from './FilterMenu/useFilterCategories';
import IdeaTable from './IdeaTable';
import InputDisplayToggle, { InputDisplay } from './InputDisplayToggle';
import styles from './InputManager.module.css';
import ListActions from './ListActions';
import ListToolbar from './ListToolbar';
import messages from './messages';
import NoMatchingInputs from './NoMatchingInputs';
import SideColumn from './SideColumn';
import VotingOptionActions from './SideColumn/VotingOptionActions';
import SidePanel from './SidePanel';
import useAutoTagLabels from './useAutoTagLabels';
import useInputTermLabels from './useInputTermLabels';
import useListedIdeas from './useListedIdeas';
import useListNavigation from './useListNavigation';
import useManagerParams, { DEFAULT_SORT } from './useManagerParams';
import usePhaseCounts from './usePhaseCounts';
import usePickerOptions from './usePickerOptions';
import useSelection from './useSelection';
import useStatPresets, { isOnlyFilter } from './useStatPresets';
import { hasAutoTaggedInputs } from './utils';
import 'design-system/tokens.css';

const ManagedInputsMap = lazy(() => import('./ManagedInputsMap'));

const getListBody = (
  phaseTotal: number | undefined,
  hasFilters: boolean,
  listedCount: number
) => {
  if (phaseTotal === 0 && !hasFilters) return 'empty';
  if (listedCount === 0) return 'noMatches';
  return 'table';
};

interface Props {
  project: IProjectData;
  phase: IPhaseData;
}

const InputManager = ({ project, phase }: Props) => {
  const { formatMessage } = useIntl();
  const isVoting = phase.attributes.participation_method === 'voting';
  const localize = useLocalize();
  const { termCount } = useInputTermLabels();
  const inputTerm = phase.attributes.input_term;
  const type: ManagerType =
    phase.attributes.participation_method === 'proposals'
      ? 'ProjectProposals'
      : 'ProjectIdeas';
  const isProposals = type === 'ProjectProposals';
  const { available_views, presentation_mode } = phase.attributes;
  const mapAvailable = (available_views ?? [presentation_mode]).includes('map');
  const [displayOverride, setDisplayOverride] = useState<InputDisplay>();
  const display =
    displayOverride ?? (presentation_mode === 'map' ? 'map' : 'list');
  const showMap = mapAvailable && display === 'map';
  const votingMethod = phase.attributes.voting_method;
  const defaultSort = !votingMethod
    ? DEFAULT_SORT
    : votingMethod === 'budgeting'
    ? 'total_baskets'
    : 'total_votes';
  const {
    filters,
    queryParameters,
    isWaitingForAuthorFields,
    sort,
    searchTerm,
    selectedIdeaId,
    setFilters,
    clearFilters,
    showOnly,
    setSort,
    setSearchTerm,
    setSelectedIdeaId,
  } = useManagerParams(phase.id, defaultSort);

  const listedPhaseId = isProposals ? phase.id : filters.phase;
  const scope = isProposals
    ? { projects: [project.id], phase: phase.id }
    : { projects: [project.id], phase: listedPhaseId, transitive: true };
  const filterParameters = { ...queryParameters, ...scope };
  const {
    ideas,
    isChanging: isChangingList,
    isError,
    refetch,
    hasMore,
    isLoadingMore,
    loadMore,
  } = useListedIdeas(filterParameters, { enabled: !isWaitingForAuthorFields });
  const { data: filteredCounts } = useIdeasFilterCounts(
    filterParameters,
    !isWaitingForAuthorFields
  );
  const { data: phases } = usePhases(project.id);
  const {
    counts,
    failed: countsFailed,
    retry: retryCounts,
  } = usePhaseCounts(scope);
  const { statuses, tagOptions } = usePickerOptions(type, project.id);
  const aiPlan = useAiPlan();
  const { data: topics } = useInputTopics(project.id);
  const projectTags = topics?.data ?? [];
  const askAi = useAskAi(phase.id);
  const topTag = useTopTag(project.id, counts?.byTopic);
  const foldTimeline = useFoldTimeline();
  const { collapsed: isTimelineFolded } = useParticipationPanel();
  const reviewQueue = useReviewQueue(phase);
  const reviewView = reviewQueue.isOpen && (
    <ReviewView
      phase={phase}
      items={reviewQueue.items}
      onClose={reviewQueue.close}
    />
  );
  const presets = useStatPresets({ type, phase, counts, statuses });
  const activePreset = presets.find((preset) =>
    isOnlyFilter(filters, preset.filter)
  );
  const categories = useFilterCategories({
    type,
    projectId: project.id,
    phase,
    filters,
    setFilters,
    counts,
  });

  const listedPhase =
    listedPhaseId === phase.id
      ? phase
      : phases?.data.find((item) => item.id === listedPhaseId);
  const { data: phaseAutoTags } = usePhaseAutoTags({ phaseId: phase.id });
  const { available, initial } = getColumns(listedPhase, {
    isProposals,
    hasTags: projectTags.length > 0,
    hasAutoTags: hasAutoTaggedInputs(
      phaseAutoTags?.data ?? [],
      counts?.byAutoTag
    ),
  });
  const listedVotingMethod = listedPhase?.attributes.voting_method;
  const { data: leaders, isPlaceholderData: isChangingLeader } = useIdeas(
    {
      ...scope,
      sort:
        listedVotingMethod === 'budgeting' ? 'total_baskets' : 'total_votes',
      'page[size]': 1,
    },
    { enabled: !!listedVotingMethod }
  );
  const leadingVoteCount = isChangingLeader
    ? undefined
    : leaders?.data[0]?.attributes.total_votes;
  const [chosenColumns, setChosenColumns] = useState<ColumnKey[] | null>(null);

  const [editingIdeaId, setEditingIdeaId] = useState<string>();

  const listedIdeas = ideas ?? [];
  const filteredTotal = filteredCounts?.data.attributes.total;
  const selection = useSelection(listedIdeas, filterParameters);

  // Editing an attribute the list is filtered on can take inputs off the
  // list. Left selected, a later batch action would reach unlisted inputs.
  const filteredOn: Record<BatchAttribute, boolean> = {
    status: filters.statuses.length > 0 || filters.reply === 'awaiting',
    assignee: filters.assignees.length > 0,
    tags: filters.topics.length > 0,
    phases: false,
  };

  const openPanel = (ideaId: string) => {
    foldTimeline();
    selection.clear();
    setSelectedIdeaId(ideaId);
  };

  const navigation = useListNavigation({
    openIdeaId: selectedIdeaId,
    ideas,
    total: filteredTotal,
    hasMore,
    loadMore,
    onOpen: openPanel,
  });

  const hasFilters =
    categories.some((category) => category.isActive) ||
    !!searchTerm ||
    filters.ids.length > 0;
  const listBody = getListBody(counts?.total, hasFilters, listedIdeas.length);
  const autoTagLabels = useAutoTagLabels(
    phase.id,
    listedIdeas.map((idea) => idea.id),
    { enabled: (chosenColumns ?? initial).includes('autoTags') }
  );

  // Without the counts, an empty phase would first show the full list with
  // "no results" before switching to its empty view. Counts that failed get
  // their own error in the side column, so the list still shows.
  if (!counts && !hasFilters && !isError && !countsFailed) {
    return <ManageSkeleton listsInputs />;
  }

  // A filter on the author's answers in the URL needs its field first: the
  // list, map and total would otherwise show every input for a moment.
  if (isWaitingForAuthorFields) {
    return <ManageSkeleton listsInputs />;
  }

  // AI reads the inputs, so it waits for the first one.
  const noInputsReason =
    counts?.total === 0
      ? formatMessage(messages.availableOnceInputs, { inputTerm })
      : undefined;
  const askAiDisabledReason = aiPlan.hasAnalysis
    ? noInputsReason
    : formatMessage(askAiMessages.analysisLocked);
  const showsAskAi = !askAiDisabledReason && askAi.state.visibility === 'open';
  // Beside the chat the list narrows: the auto tags step aside, so the
  // text keeps its room.
  const columns = (chosenColumns ?? initial).filter(
    (column) =>
      available.includes(column) && !(showsAskAi && column === 'autoTags')
  );

  return (
    <ManageLayout
      listScrolls
      hasFloatingPanel={!!selectedIdeaId}
      // The timeline opened by hand beside the chat: the cards step aside.
      isSideHidden={showsAskAi && !isTimelineFolded}
      side={
        // A voting phase without options: the ways to add the first ones.
        isVoting && counts?.total === 0 ? (
          <VotingOptionActions phase={phase} />
        ) : (
          <SideColumn
            type={type}
            project={project}
            phase={phase}
            counts={counts}
            countsFailed={countsFailed}
            onRetryCounts={retryCounts}
            statuses={statuses}
            selectedIds={selection.selectedIds}
            filters={filters}
            setFilters={setFilters}
            autoTag={
              <AutoTag
                phase={phase}
                projectId={project.id}
                inputTerm={inputTerm}
                projectTags={{
                  tags: projectTags,
                  counts: counts?.byTopic,
                }}
                autoTagCounts={counts?.byAutoTag}
                filters={filters}
                setFilters={setFilters}
                selectedIds={selection.selectedIds}
                listFilters={filterParameters}
                listedCount={filteredTotal}
                allCount={counts?.total}
                disabledReason={
                  aiPlan.hasAutoTag
                    ? noInputsReason
                    : formatMessage(autoTagMessages.autoTagLocked)
                }
                isLocked={!aiPlan.hasAutoTag}
              />
            }
            reviewStat={
              // A phase without inputs only counts what is new, unless the
              // review queue holds something.
              (counts?.total !== 0 ||
                !!reviewQueue.items?.meta.counts.pending) && (
                <ReviewStat queue={reviewQueue} />
              )
            }
          />
        )
      }
      cover={reviewView}
      aside={
        showsAskAi && (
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
            allCount={counts?.total}
            isFiltered={hasFilters}
            countLabel={termCount}
            inputTerm={inputTerm}
            canAsk={aiPlan.hasQuestions}
            topTag={topTag}
            renderInput={(ideaId, quote) => (
              <CitedIdea
                ideaId={ideaId}
                projectId={project.id}
                phaseId={phase.id}
                type={type}
                quote={quote}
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
          disabledReason={askAiDisabledReason}
          isLocked={!aiPlan.hasAnalysis}
        />
      }
    >
      <ListToolbar
        type={type}
        projectId={project.id}
        count={filteredTotal}
        actions={
          !isVoting && (
            <ListActions
              type={type}
              phase={phase}
              selectedIds={selection.selectedIds}
            />
          )
        }
        // Voting phases export from the side column, ticked rows included.
        selectionActions={
          !isVoting && (
            <ExportButton
              type={type}
              projectId={project.id}
              selectedIds={selection.selectedIds}
            />
          )
        }
        displayToggle={
          mapAvailable && (
            <InputDisplayToggle
              display={display}
              onChange={setDisplayOverride}
            />
          )
        }
        selectedIdeas={selection.selectedIdeas}
        onUpdated={(updatedIdeas, attribute) =>
          filteredOn[attribute]
            ? selection.deselect(updatedIdeas.map((idea) => idea.id))
            : selection.refresh(updatedIdeas)
        }
        onClearSelection={selection.clear}
        onDeleted={selection.deselect}
        onDeselect={selection.deselect}
        deselectUpdated={filters.reply === 'awaiting'}
        isSelectingAll={selection.isSelectingAll}
        selectAllFailed={selection.selectAllFailed}
        searchTerm={searchTerm}
        onSearch={setSearchTerm}
        categories={categories}
      />
      <FilterChips
        categories={categories}
        preset={
          activePreset && {
            label: activePreset.label,
            onRemove: () =>
              setFilters({ phase: filters.phase }, { replace: true }),
          }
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
      <div className={styles.list}>
        {showMap ? (
          <Suspense fallback={<Spinner />}>
            <ManagedInputsMap
              projectId={project.id}
              filters={{
                ...filterParameters,
                projectIds: [project.id],
                phaseId: listedPhaseId,
              }}
              selectedIdeaId={selectedIdeaId}
              onSelectIdea={(ideaId) => {
                if (ideaId) openPanel(ideaId);
                else setSelectedIdeaId(undefined);
              }}
            />
          </Suspense>
        ) : isError ? (
          <ListLoadError onRetry={() => refetch()} />
        ) : !ideas ? (
          <ListRowsSkeleton />
        ) : (
          <div className={isChangingList ? styles.changing : styles.body}>
            <IdeaTable
              ideas={listedIdeas}
              columns={columns}
              availableColumns={available}
              onChangeColumns={setChosenColumns}
              sort={sort}
              leadingVoteCount={leadingVoteCount}
              onSort={setSort}
              statuses={statuses}
              tagLabels={
                new Map(
                  tagOptions.map((option) => [option.value, option.label])
                )
              }
              autoTagLabels={autoTagLabels}
              selectedIds={new Set(selection.selectedIds)}
              onSelectShown={selection.selectShown}
              total={filteredTotal}
              onSelectAll={selection.selectAll}
              onClearSelection={selection.clear}
              openIdeaId={selectedIdeaId}
              onOpen={openPanel}
              onLoadMore={loadMore}
              isLoadingMore={isLoadingMore}
              emptyState={
                listBody === 'empty' ? (
                  <EmptyState phase={phase} />
                ) : listBody === 'noMatches' ? (
                  <NoMatchingInputs onClearFilters={clearFilters} />
                ) : undefined
              }
            />
          </div>
        )}
        {ideas && isChangingList && (
          <div className={styles.changingSpinner}>
            <Spinner />
          </div>
        )}
      </div>
      <SidePanel
        ideaId={selectedIdeaId}
        type={type}
        context={localize(phase.attributes.title_multiloc)}
        listedPhase={listedPhase}
        navigation={navigation}
        onEdit={setEditingIdeaId}
        onClose={() => setSelectedIdeaId(undefined)}
        isEditing={!!editingIdeaId}
      />
      {editingIdeaId && (
        <EditInputModal
          key={editingIdeaId}
          ideaId={editingIdeaId}
          phaseId={phase.id}
          onClose={() => setEditingIdeaId(undefined)}
        />
      )}
    </ManageLayout>
  );
};

export default InputManager;
