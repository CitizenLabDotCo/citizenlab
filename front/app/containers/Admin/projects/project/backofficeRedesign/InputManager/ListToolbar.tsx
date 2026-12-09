import React, { ReactNode } from 'react';

import ActionStatus from 'design-system/ActionStatus';
import Divider from 'design-system/Divider';

import { IIdeaData } from 'api/ideas/types';

import { ManagerType } from 'components/admin/PostManager';

import { useIntl } from 'utils/cl-intl';

import BatchBar from './BatchBar';
import DeletedInputsBar from './BatchBar/DeletedInputsBar';
import { BatchAttribute } from './BatchBar/useBatchActions';
import useBatchFeedback from './BatchBar/useBatchFeedback';
import FilterMenu from './FilterMenu';
import { FilterCategory } from './FilterMenu/useFilterCategories';
import styles from './ListToolbar.module.css';
import messages from './messages';
import SearchToggle from './SearchToggle';
import useInputTermLabels from './useInputTermLabels';

interface Props {
  type: ManagerType;
  projectId: string;
  count: number | undefined;
  displayToggle?: ReactNode;
  // Import, export and add, after the search and the filters.
  actions?: ReactNode;
  selectedIdeas: IIdeaData[];
  onUpdated: (ideas: IIdeaData[], attribute: BatchAttribute) => void;
  onClearSelection: () => void;
  /** Runs once inputs left the list: deleted, restored or deleted for good. */
  onDeleted: (ideaIds: string[]) => void;
  selectAllFailed: boolean;
  /** Whether the list shows the bin, where the selection is restored or deleted for good. */
  isShowingDeleted: boolean;
  searchTerm: string | undefined;
  onSearch: (term: string | null) => void;
  categories: FilterCategory[];
}

const ListToolbar = ({
  type,
  projectId,
  count,
  displayToggle,
  actions,
  selectedIdeas,
  onUpdated,
  onClearSelection,
  onDeleted,
  selectAllFailed,
  isShowingDeleted,
  searchTerm,
  onSearch,
  categories,
}: Props) => {
  const { formatMessage } = useIntl();
  const { inputTerm, termCount } = useInputTermLabels();
  const { feedback, setFeedback, dismiss } = useBatchFeedback();

  return (
    <div className={styles.toolbar}>
      {feedback ? (
        <ActionStatus
          state={feedback.state}
          message={feedback.message}
          onDismiss={dismiss}
        />
      ) : selectedIdeas.length > 0 && isShowingDeleted ? (
        <DeletedInputsBar
          ideaIds={selectedIdeas.map((idea) => idea.id)}
          onFeedback={setFeedback}
          onClear={onClearSelection}
          onDone={onDeleted}
          selectAllFailed={selectAllFailed}
        />
      ) : selectedIdeas.length > 0 ? (
        <BatchBar
          type={type}
          projectId={projectId}
          ideas={selectedIdeas}
          onUpdated={onUpdated}
          onFeedback={setFeedback}
          onClear={onClearSelection}
          onDeleted={onDeleted}
          selectAllFailed={selectAllFailed}
        />
      ) : (
        <span className={styles.count}>
          {count !== undefined && termCount(count)}
        </span>
      )}
      {/* Ticked rows hide the view, the search and the filters: the batch
          actions take their place. */}
      {(selectedIdeas.length === 0 || !!feedback) && (
        <div className={styles.display}>
          {displayToggle && (
            <>
              {displayToggle}
              <span className={styles.divider}>
                <Divider orientation="vertical" />
              </span>
            </>
          )}
          <SearchToggle
            label={formatMessage(messages.searchTerms, { inputTerm })}
            searchTerm={searchTerm}
            onChange={onSearch}
            resultCount={count ?? 0}
          />
          <FilterMenu categories={categories} />
          {actions && (
            <>
              <span className={styles.divider}>
                <Divider orientation="vertical" />
              </span>
              {actions}
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default ListToolbar;
