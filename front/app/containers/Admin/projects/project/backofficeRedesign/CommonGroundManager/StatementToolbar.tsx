import React, { useRef } from 'react';

import ActionStatus from 'design-system/ActionStatus';
import Text from 'design-system/Text';

import { IIdeaData } from 'api/ideas/types';

import { useIntl } from 'utils/cl-intl';

import useBatchFeedback from '../InputManager/BatchBar/useBatchFeedback';
import FilterMenu from '../InputManager/FilterMenu';
import { FilterCategory } from '../InputManager/FilterMenu/useFilterCategories';
import SearchToggle from '../InputManager/SearchToggle';

import styles from './CommonGroundManager.module.css';
import messages from './messages';
import StatementBatchBar from './StatementBatchBar';
import 'design-system/tokens.css';

interface Props {
  selectedIdeas: IIdeaData[];
  listedTotal: number | undefined;
  onClearSelection: () => void;
  onDeleted: (ideaIds: string[]) => void;
  selectAllFailed: boolean;
  search: string | undefined;
  onSearch: (term: string | null) => void;
  agreementCategory: FilterCategory;
  onClearFilters: () => void;
}

const StatementToolbar = ({
  selectedIdeas,
  listedTotal,
  onClearSelection,
  onDeleted,
  selectAllFailed,
  search,
  onSearch,
  agreementCategory,
  onClearFilters,
}: Props) => {
  const { formatMessage } = useIntl();
  const toolbarRef = useRef<HTMLDivElement>(null);
  const { feedback, setFeedback, dismiss } = useBatchFeedback(toolbarRef);

  return (
    <div className={styles.toolbar} ref={toolbarRef}>
      {feedback ? (
        <ActionStatus
          state={feedback.state}
          message={feedback.message}
          onDismiss={dismiss}
        />
      ) : selectedIdeas.length > 0 ? (
        <StatementBatchBar
          ideas={selectedIdeas}
          onClear={onClearSelection}
          onFeedback={setFeedback}
          onDeleted={onDeleted}
          selectAllFailed={selectAllFailed}
        />
      ) : (
        <Text variant="title" tone="primary">
          {listedTotal !== undefined &&
            formatMessage(messages.statementCount, { count: listedTotal })}
        </Text>
      )}
      <div className={styles.display}>
        <SearchToggle
          label={formatMessage(messages.searchStatements)}
          searchTerm={search}
          onChange={onSearch}
          resultCount={listedTotal ?? 0}
        />
        <FilterMenu
          categories={[agreementCategory]}
          onClearAll={onClearFilters}
        />
      </div>
    </div>
  );
};

export default StatementToolbar;
