import React, { lazy, Suspense, useState } from 'react';

import Spinner from 'design-system/Spinner';

import useIdeas from 'api/ideas/useIdeas';
import useIdeasFilterCounts from 'api/ideas_filter_counts/useIdeasFilterCounts';
import { IPhaseData } from 'api/phases/types';
import usePhases from 'api/phases/usePhases';
import { IProjectData } from 'api/projects/types';

import useLocalize from 'hooks/useLocalize';

import { ManagerType } from 'components/admin/PostManager';

import { useIntl } from 'utils/cl-intl';
import { getPageNumberFromUrl } from 'utils/paginationUtils';

import ListLoadError from '../Phase/ListLoadError';
import ManageLayout from '../Phase/ManageLayout';
import ReviewStat from '../ReviewQueue/ReviewStat';
import ReviewView from '../ReviewQueue/ReviewView';
import useReviewQueue from '../ReviewQueue/useReviewQueue';
import DeletedStat from '../SurveyResponseManager/DeletedStat';
import useDeletedCategory from '../SurveyResponseManager/useDeletedCategory';
import ListRowsSkeleton from '../WorkspaceSkeleton/ListRowsSkeleton';
import ManageSkeleton from '../WorkspaceSkeleton/ManageSkeleton';

import { isAiAttributeColumn } from './aiAttributes';
import AskAiPanel from './AskAi/AskAiPanel';
import AskAiStrip from './AskAi/AskAiStrip';
import CitedIdea from './AskAi/CitedIdea';
import askAiMessages from './AskAi/messages';
import useAiPlan from './AskAi/useAiPlan';
import useAskAi from './AskAi/useAskAi';
import AutoTag from './AutoTag';
import autoTagMessages from './AutoTag/messages';
import { BatchAttribute } from './BatchBar/useBatchActions';
import ChannelsCard from './Channels/ChannelsCard';
import { ColumnKey, getColumns, orderColumns } from './columns';
import EditInputModal from './EditInputModal';
import EmptyState from './EmptyState';
import FilterChips from './FilterMenu/FilterChips';
import useFilterCategories from './FilterMenu/useFilterCategories';
import IdeaTable from './IdeaTable';
import InputDisplayToggle, { InputDisplay } from './InputDisplayToggle';
import styles from './InputManager.module.css';
import ListToolbar from './ListToolbar';
import messages from './messages';
import NoMatches from './NoMatches';
import NoMatchingInputs from './NoMatchingInputs';
import SideColumn from './SideColumn';
import OfflineCollection from './SideColumn/OfflineCollection';
import VotingOptionActions from './SideColumn/VotingOptionActions';
import SidePanel from './SidePanel';
import useAutoTags from './useAutoTags';
import useBin from './useBin';
import useInputTermLabels from './useInputTermLabels';
import useManagerParams, { DEFAULT_SORT } from './useManagerParams';
import usePanelNavigation from './usePanelNavigation';
import usePhaseCounts from './usePhaseCounts';
import usePickerOptions from './usePickerOptions';
import useSelection from './useSelection';
import useStatPresets, { isOnlyFilter } from './useStatPresets';
import 'design-system/tokens.css';

const ManagedInputsMap = lazy(() => import('./ManagedInputsMap'));

const PAGE_SIZE = 20;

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
  const isLive = project.attributes.publication_status !== 'draft';
  const isVoting = phase.attributes.participation_method === 'voting';
  const localize = useLocalize();
  const { termCount, capitalizedTerms } = useInputTermLabels();
  const { canBin } = useBin();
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
  } = useManagerParams(phase.id, defaultSort);

  const listedPhaseId = isProposals ? phase.id : filters.phase;
  const scope = isProposals
    ? { projects: [project.id], phase: phase.id }
    : { projects: [project.id], phase: listedPhaseId, transitive: true };
  // The bin lists the deleted inputs instead, with the same filters.
  const showDeleted = canBin && !!filters.deleted;
  const filterParameters = {
    ...queryParameters,
    ...scope,
    deleted: showDeleted || undefined,
  };
  const listParameters = { ...filterParameters, 'page[size]': PAGE_SIZE };

  const {
    data: ideas,
    isPlaceholderData: isChangingList,
    isError,
    refetch,
  } = useIdeas({
    ...listParameters,
    'page[number]': page,
  });
  const { data: filteredCounts } = useIdeasFilterCounts(filterParameters);
  const { data: deletedCounts } = useIdeasFilterCounts(
    { ...scope, deleted: true },
    canBin
  );
  const deletedTotal = deletedCounts?.data.attributes.total;
  const { data: phases } = usePhases(project.id);
  const counts = usePhaseCounts(scope);
  const { statuses, tagOptions } = usePickerOptions(type, project.id);
  const tagLabels = new Map(
    tagOptions.map((option) => [option.value, option.label])
  );
  const aiPlan = useAiPlan();
  // Auto tags come with AI analysis: without it, internal tags are just tags.
  const allAutoTags = useAutoTags(project.id);
  const autoTags = aiPlan.hasAnalysis ? allAutoTags : [];
  const hasAutoTags = autoTags.length > 0;
  const { data: untaggedCounts } = useIdeasFilterCounts(
    { ...scope, without_internal_input_topics: true },
    hasAutoTags
  );
  const untaggedCount = untaggedCounts?.data.attributes.total;
  const askAi = useAskAi(phase.id);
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
  const deletedCategory = useDeletedCategory({
    optionLabel: capitalizedTerms,
    isSelected: showDeleted,
    onChange: (deleted) => setFilters({ deleted }),
    count: deletedTotal,
  });
  const baseCategories = useFilterCategories({
    type,
    projectId: project.id,
    phase,
    filters,
    setFilters,
    counts,
    autoTags: aiPlan.hasAnalysis
      ? { tags: autoTags, untaggedCount }
      : undefined,
  });

  // Offered while the bin holds something or is shown.
  const categories =
    deletedTotal !== undefined && (deletedTotal > 0 || showDeleted)
      ? [...baseCategories, deletedCategory]
      : baseCategories;

  const listedPhase =
    listedPhaseId === phase.id
      ? phase
      : phases?.data.find((item) => item.id === listedPhaseId);
  const { available, initial: phaseColumns } = getColumns(
    listedPhase,
    isProposals
  );
  // Once the phase has auto tags, they show from the start. Before, there is
  // no column for them.
  const initial = hasAutoTags
    ? orderColumns([...phaseColumns, 'autoTags'])
    : phaseColumns;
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
  // What Auto-tag finds out comes with AI analysis.
  const shownColumns = available.filter(
    (column) =>
      (column !== 'autoTags' || hasAutoTags) &&
      (!isAiAttributeColumn(column) || aiPlan.hasAnalysis)
  );
  const columns = (chosenColumns ?? initial).filter((column) =>
    shownColumns.includes(column)
  );

  const [editingIdeaId, setEditingIdeaId] = useState<string>();

  const pageIdeas = ideas?.data ?? [];
  const lastPage = (ideas && getPageNumberFromUrl(ideas.links.last)) || 1;
  const filteredTotal = filteredCounts?.data.attributes.total;
  const selection = useSelection(pageIdeas, filterParameters);

  // Editing an attribute the list is filtered on can take inputs off the
  // list. Left selected, a later batch action would reach unlisted inputs.
  const filteredOn: Record<BatchAttribute, boolean> = {
    status: filters.statuses.length > 0 || filters.reply === 'awaiting',
    assignee: filters.assignees.length > 0,
    tags: filters.topics.length > 0 || !!filters.untagged,
    phases: false,
  };

  const openPanel = (ideaId: string) => {
    selection.clear();
    setSelectedIdeaId(ideaId);
  };

  const navigation = usePanelNavigation({
    openIdeaId: selectedIdeaId,
    pageIdeas,
    listParameters,
    page,
    pageSize: PAGE_SIZE,
    lastPage,
    total: filteredTotal,
    onOpen: openPanel,
    onChangePage: setPage,
  });

  const hasFilters =
    categories.some((category) => category.isActive) ||
    !!searchTerm ||
    filters.ids.length > 0;
  const listBody = getListBody(counts?.total, hasFilters, pageIdeas.length);

  // Without the counts, an empty phase would first show the full list with
  // "no results" before switching to its empty view.
  if (!counts && !hasFilters && !isError) {
    return <ManageSkeleton />;
  }

  // Nothing in the phase yet: the library drops the stats, the export and the
  // toolbar, but keeps the ways to add the first inputs and the channels they
  // can come in through.
  if (counts?.total === 0 && !hasFilters && !deletedTotal) {
    return (
      <ManageLayout
        side={
          isVoting ? (
            <VotingOptionActions phase={phase} />
          ) : (
            <OfflineCollection phase={phase}>
              <ChannelsCard phase={phase} />
            </OfflineCollection>
          )
        }
      >
        <EmptyState phase={phase} isLive={isLive} />
      </ManageLayout>
    );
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

  return (
    <ManageLayout
      side={
        <SideColumn
          type={type}
          project={project}
          phase={phase}
          counts={counts}
          statuses={statuses}
          selectedIds={selection.selectedIds}
          filters={filters}
          setFilters={setFilters}
          autoTag={
            <AutoTag
              phase={phase}
              projectId={project.id}
              inputTerm={inputTerm}
              autoTags={autoTags}
              tagCounts={counts?.byTopic}
              untaggedCount={untaggedCount}
              filters={filters}
              setFilters={setFilters}
              selectedIds={selection.selectedIds}
              listFilters={filterParameters}
              allFilters={scope}
              listedCount={filteredTotal}
              allCount={counts?.total}
              isFiltered={hasFilters}
              countLabel={termCount}
              tagOptions={tagOptions}
              disabledReason={
                aiPlan.hasAutoTag
                  ? noInputsReason
                  : formatMessage(autoTagMessages.autoTagLocked)
              }
              isLocked={!aiPlan.hasAutoTag}
            />
          }
          extraStats={
            <>
              {canBin && deletedTotal !== undefined && (
                <DeletedStat
                  count={deletedTotal}
                  isShowing={showDeleted}
                  onToggle={() => setFilters({ deleted: !showDeleted })}
                />
              )}
              <ReviewStat queue={reviewQueue} />
            </>
          }
        />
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
            renderInput={(ideaId, quote) => (
              <CitedIdea
                ideaId={ideaId}
                projectId={project.id}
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
        onDeleted={(ideaIds) => {
          selection.deselect(ideaIds);
          // The current page may be gone after the delete.
          setPage(1);
        }}
        selectAllFailed={selection.selectAllFailed}
        isShowingDeleted={showDeleted}
        searchTerm={searchTerm}
        onSearch={setSearchTerm}
        categories={categories}
        onClearFilters={clearFilters}
      />
      <FilterChips
        categories={categories}
        count={
          filteredTotal !== undefined ? termCount(filteredTotal) : undefined
        }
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
          <div className={isChangingList ? styles.changing : undefined}>
            {listBody === 'empty' && (
              <EmptyState phase={phase} isLive={isLive} />
            )}
            {listBody === 'noMatches' &&
              (searchTerm ? (
                <NoMatches onClearFilters={clearFilters} hasSearch />
              ) : (
                <NoMatchingInputs onClearFilters={clearFilters} />
              ))}
            {listBody === 'table' && (
              <IdeaTable
                ideas={pageIdeas}
                columns={columns}
                availableColumns={shownColumns}
                onChangeColumns={setChosenColumns}
                sort={sort}
                showVoteThumbnails={!!listedVotingMethod}
                leadingVoteCount={leadingVoteCount}
                onSort={setSort}
                statuses={statuses}
                tagLabels={tagLabels}
                selectedIds={new Set(selection.selectedIds)}
                onSelectOnPage={selection.selectOnPage}
                total={filteredTotal}
                onSelectAll={selection.selectAll}
                onClearSelection={selection.clear}
                openIdeaId={selectedIdeaId}
                onOpen={openPanel}
                currentPage={page}
                lastPage={lastPage}
                onChangePage={setPage}
              />
            )}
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
