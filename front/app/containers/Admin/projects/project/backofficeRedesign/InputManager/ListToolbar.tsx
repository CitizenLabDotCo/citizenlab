import React, { ReactNode, useRef, useState } from 'react';

import ActionStatus from 'design-system/ActionStatus';
import Divider from 'design-system/Divider';

import { IIdeaData } from 'api/ideas/types';

import { ManagerType } from 'components/admin/PostManager';

import { useIntl } from 'utils/cl-intl';

import BatchBar from './BatchBar';
import DeletedInputsBar from './BatchBar/DeletedInputsBar';
import {
  EMPTY_UPDATE_DRAFT,
  OfficialUpdateDraft,
} from './BatchBar/OfficialUpdateModal';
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
  onDeselect: (ideaIds: string[], originalSelection: string[]) => void;
  /** Inputs that got an official update leave the list, e.g. "Waiting for a reply". */
  deselectUpdated: boolean;
  isSelectingAll: boolean;
  selectAllFailed: boolean;
  /** Whether the list shows the bin, where the selection is restored or deleted for good. */
  isShowingDeleted: boolean;
  searchTerm: string | undefined;
  onSearch: (term: string | null) => void;
  categories: FilterCategory[];
}

const recipientKey = (ids: string[]) => ids.sort().join(',');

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
  onDeselect,
  deselectUpdated,
  isSelectingAll,
  selectAllFailed,
  isShowingDeleted,
  searchTerm,
  onSearch,
  categories,
}: Props) => {
  const { formatMessage } = useIntl();
  const { inputTerm, termCount } = useInputTermLabels();
  const toolbarRef = useRef<HTMLDivElement>(null);
  const { feedback, setFeedback, dismiss } = useBatchFeedback(toolbarRef);

  // The draft stays while inputs are added or removed, as it did inside the
  // batch bar, and goes once nothing is selected. Other recipients make it a
  // new send, so it gets a new request id.
  const recipients = recipientKey(selectedIdeas.map(({ id }) => id));
  const [batch, setBatch] = useState({ recipients, draft: EMPTY_UPDATE_DRAFT });
  if (batch.recipients !== recipients) {
    setBatch({
      recipients,
      draft:
        selectedIdeas.length === 0
          ? EMPTY_UPDATE_DRAFT
          : { body: batch.draft.body, author: batch.draft.author },
    });
  }

  const setUpdateDraft = (draft: OfficialUpdateDraft) =>
    setBatch({ recipients, draft });

  const handleUpdatePosted = (postedIds: string[], allPosted: boolean) => {
    if (allPosted) {
      setBatch((current) =>
        current.recipients === recipients
          ? { recipients, draft: EMPTY_UPDATE_DRAFT }
          : current
      );
      if (deselectUpdated) {
        onDeselect(
          postedIds,
          selectedIdeas.map(({ id }) => id)
        );
      }
    } else {
      const posted = new Set(postedIds);
      const remaining = recipientKey(
        selectedIdeas.map(({ id }) => id).filter((id) => !posted.has(id))
      );
      setBatch((current) =>
        current.recipients === recipients
          ? { ...current, recipients: remaining }
          : current
      );
      onDeselect(
        postedIds,
        selectedIdeas.map(({ id }) => id)
      );
    }
  };

  return (
    <div className={styles.toolbar} ref={toolbarRef}>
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
          onUpdatePosted={handleUpdatePosted}
          updateDraft={batch.draft}
          onUpdateDraftChange={setUpdateDraft}
          isSelectingAll={isSelectingAll}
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
