import React, { lazy, Suspense, useState } from 'react';

import Spinner from 'design-system/Spinner';

import useIdeas from 'api/ideas/useIdeas';
import useIdeasFilterCounts from 'api/ideas_filter_counts/useIdeasFilterCounts';
import { IPhaseData } from 'api/phases/types';
import usePhases from 'api/phases/usePhases';
import { IProjectData } from 'api/projects/types';

import useLocalize from 'hooks/useLocalize';

import { ManagerType } from 'components/admin/PostManager';

import { getPageNumberFromUrl } from 'utils/paginationUtils';

import ListLoadError from '../Phase/ListLoadError';
import ManageLayout from '../Phase/ManageLayout';
import ListRowsSkeleton from '../WorkspaceSkeleton/ListRowsSkeleton';
import ManageSkeleton from '../WorkspaceSkeleton/ManageSkeleton';

import { BatchAttribute } from './BatchBar/useBatchActions';
import { ColumnKey, getColumns } from './columns';
import EditInputModal from './EditInputModal';
import EmptyState from './EmptyState';
import FilterChips from './FilterMenu/FilterChips';
import useFilterCategories from './FilterMenu/useFilterCategories';
import IdeaTable from './IdeaTable';
import InputDisplayToggle, { InputDisplay } from './InputDisplayToggle';
import styles from './InputManager.module.css';
import ListToolbar from './ListToolbar';
import NoMatches from './NoMatches';
import SideColumn from './SideColumn';
import OfflineCollection from './SideColumn/OfflineCollection';
import VotingOptionActions from './SideColumn/VotingOptionActions';
import SidePanel from './SidePanel';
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
  const isLive = project.attributes.publication_status !== 'draft';
  const isVoting = phase.attributes.participation_method === 'voting';
  const localize = useLocalize();
  const { termCount } = useInputTermLabels();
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
    setSort,
    setPage,
    setSearchTerm,
    setSelectedIdeaId,
  } = useManagerParams(phase.id, defaultSort);

  const listedPhaseId = isProposals ? phase.id : filters.phase;
  const scope = isProposals
    ? { projects: [project.id], phase: phase.id }
    : { projects: [project.id], phase: listedPhaseId, transitive: true };
  const filterParameters = { ...queryParameters, ...scope };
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
  const { data: phases } = usePhases(project.id);
  const {
    counts,
    failed: countsFailed,
    retry: retryCounts,
  } = usePhaseCounts(scope);
  const { statuses, tagOptions } = usePickerOptions(type, project.id);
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
  const { available, initial } = getColumns(listedPhase, isProposals);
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
  const columns = (chosenColumns ?? initial).filter((column) =>
    available.includes(column)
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
    tags: filters.topics.length > 0,
    phases: false,
  };

  const openPanel = (ideaId: string, nextPage?: number) => {
    selection.clear();
    setSelectedIdeaId(ideaId, nextPage);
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
  });

  const hasFilters =
    categories.some((category) => category.isActive) || !!searchTerm;
  const listBody = getListBody(counts?.total, hasFilters, pageIdeas.length);

  // Without the counts, an empty phase would first show the full list with
  // "no results" before switching to its empty view. Counts that failed get
  // their own error in the side column, so the list still shows.
  if (!counts && !hasFilters && !isError && !countsFailed) {
    return <ManageSkeleton />;
  }

  // Nothing in the phase yet: the library drops the stats, the export and the
  // toolbar, but keeps the ways to add the first inputs.
  if (counts?.total === 0 && !hasFilters) {
    return (
      <ManageLayout
        side={
          isVoting ? (
            <VotingOptionActions phase={phase} />
          ) : (
            <OfflineCollection phase={phase} />
          )
        }
      >
        <EmptyState isLive={isLive} isVoting={isVoting} />
      </ManageLayout>
    );
  }

  return (
    <ManageLayout
      side={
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
        onDeselect={selection.deselect}
        deselectUpdated={filters.reply === 'awaiting'}
        isSelectingAll={selection.isSelectingAll}
        selectAllFailed={selection.selectAllFailed}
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
              <EmptyState isLive={isLive} isVoting={isVoting} />
            )}
            {listBody === 'noMatches' && (
              <NoMatches
                onClearFilters={clearFilters}
                hasSearch={!!searchTerm}
              />
            )}
            {listBody === 'table' && (
              <IdeaTable
                ideas={pageIdeas}
                columns={columns}
                availableColumns={available}
                onChangeColumns={setChosenColumns}
                sort={sort}
                showVoteThumbnails={!!listedVotingMethod}
                leadingVoteCount={leadingVoteCount}
                onSort={setSort}
                statuses={statuses}
                tagLabels={
                  new Map(
                    tagOptions.map((option) => [option.value, option.label])
                  )
                }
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
