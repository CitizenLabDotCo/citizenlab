import React, { ReactNode, useState } from 'react';

import ActionStatus from 'design-system/ActionStatus';
import Text from 'design-system/Text';

import { IIdeaData } from 'api/ideas/types';

import { ManagerType } from 'components/admin/PostManager';

import { useIntl } from 'utils/cl-intl';

import BatchBar from './BatchBar';
import {
  EMPTY_UPDATE_DRAFT,
  OfficialUpdateDraft,
} from './BatchBar/OfficialUpdatePopover';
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
  selectedIdeas: IIdeaData[];
  onUpdated: (ideas: IIdeaData[], attribute: BatchAttribute) => void;
  onClearSelection: () => void;
  onDeleted: (ideaIds: string[]) => void;
  onDeselect: (ideaIds: string[], originalSelection: string[]) => void;
  selectAllFailed: boolean;
  searchTerm: string | undefined;
  onSearch: (term: string | null) => void;
  categories: FilterCategory[];
  onClearFilters: () => void;
}

const recipientKey = (ids: string[]) => ids.sort().join(',');

const ListToolbar = ({
  type,
  projectId,
  count,
  displayToggle,
  selectedIdeas,
  onUpdated,
  onClearSelection,
  onDeleted,
  onDeselect,
  selectAllFailed,
  searchTerm,
  onSearch,
  categories,
  onClearFilters,
}: Props) => {
  const { formatMessage } = useIntl();
  const { inputTerm, termCount } = useInputTermLabels();
  const { feedback, setFeedback, dismiss } = useBatchFeedback();
  const recipients = recipientKey(selectedIdeas.map(({ id }) => id));
  const [batch, setBatch] = useState({ recipients, draft: EMPTY_UPDATE_DRAFT });
  if (batch.recipients !== recipients) {
    setBatch({ recipients, draft: EMPTY_UPDATE_DRAFT });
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
    <div className={styles.toolbar}>
      {feedback ? (
        <ActionStatus
          state={feedback.state}
          message={feedback.message}
          onDismiss={dismiss}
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
          selectAllFailed={selectAllFailed}
        />
      ) : (
        <Text variant="title" tone="primary">
          {count !== undefined && termCount(count)}
        </Text>
      )}
      <div className={styles.display}>
        {displayToggle}
        <SearchToggle
          label={formatMessage(messages.searchTerms, { inputTerm })}
          searchTerm={searchTerm}
          onChange={onSearch}
          resultCount={count ?? 0}
        />
        <FilterMenu categories={categories} onClearAll={onClearFilters} />
      </div>
    </div>
  );
};

export default ListToolbar;
