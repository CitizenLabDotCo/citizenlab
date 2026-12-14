import React, { ReactNode } from 'react';

import Table, { TableBody, useVirtualRows } from 'design-system/Table';

import { IIdeaStatusData } from 'api/idea_statuses/types';
import { IIdeaData, Sort } from 'api/ideas/types';

import { useIntl } from 'utils/cl-intl';

import { ColumnKey } from '../columns';
import headerSelectionHandler, { allSelectedState } from '../headerSelection';
import LoadingMore from '../LoadingMore';
import messages from '../messages';
import useInputTermLabels from '../useInputTermLabels';

import HeaderRow from './HeaderRow';
import IdeaRow from './IdeaRow';
import 'design-system/tokens.css';

interface Props {
  // The inputs loaded so far; more load as the list is scrolled.
  ideas: IIdeaData[];
  columns: ColumnKey[];
  availableColumns: ColumnKey[];
  onChangeColumns: (columns: ColumnKey[]) => void;
  sort: Sort;
  leadingVoteCount?: number;
  onSort: (sort: Sort) => void;
  statuses: IIdeaStatusData[];
  // Project tag names by tag id, and auto tag names by input id.
  tagLabels: Map<string, string>;
  autoTagLabels: Map<string, string[]>;
  selectedIds: Set<string>;
  onSelectShown: (shownIds: string[], tickedIds: Set<string>) => void;
  /** How many inputs match the current filters, loaded or not. */
  total: number | undefined;
  onSelectAll: () => void;
  onClearSelection: () => void;
  openIdeaId: string | undefined;
  onOpen: (ideaId: string) => void;
  onLoadMore: () => void;
  isLoadingMore: boolean;
  // Under the column heads when there are no rows.
  emptyState?: ReactNode;
}

const IdeaTable = ({
  ideas,
  columns,
  availableColumns,
  onChangeColumns,
  sort,
  leadingVoteCount,
  onSort,
  statuses,
  tagLabels,
  autoTagLabels,
  selectedIds,
  onSelectShown,
  total,
  onSelectAll,
  onClearSelection,
  openIdeaId,
  onOpen,
  onLoadMore,
  isLoadingMore,
  emptyState,
}: Props) => {
  const { formatMessage } = useIntl();
  const { capitalizedTerms, inputTerm } = useInputTermLabels();
  // The input open in the side panel stays in view, also when it was opened
  // from a link or stepped to from the panel.
  const { indexes, scrollArea } = useVirtualRows({
    ids: ideas.map((idea) => idea.id),
    onNearEnd: onLoadMore,
    activeId: openIdeaId,
  });
  const shownIdeas = indexes.map((index) => ({ index, idea: ideas[index] }));
  const shownIds = shownIdeas.map(({ idea }) => idea.id);
  const handleSelection = headerSelectionHandler({
    shownIds,
    selectedIds,
    total,
    onSelectShown,
    onSelectAll,
    onClearSelection,
  });

  return (
    <Table
      aria-label={capitalizedTerms}
      keyboardNavigationBehavior="tab"
      rowLayout="wrap"
      scrollArea={scrollArea}
      footer={<LoadingMore isLoading={isLoadingMore} />}
      selection={{
        selectedKeys: shownIds.filter((id) => selectedIds.has(id)),
        onSelectionChange: handleSelection,
        allSelected: allSelectedState(selectedIds, total),
        selectAll: formatMessage(messages.selectAllTerms, {
          inputTerm,
          count: total ?? ideas.length,
        }),
        selectRow: formatMessage(messages.selectTerm, { inputTerm }),
        boxesOnHover: true,
      }}
    >
      <HeaderRow
        columns={columns}
        availableColumns={availableColumns}
        onChangeColumns={onChangeColumns}
        sort={sort}
        onSort={onSort}
      />
      <TableBody renderEmptyState={emptyState ? () => emptyState : undefined}>
        {shownIdeas.map(({ index, idea }) => (
          <IdeaRow
            key={idea.id}
            index={index}
            idea={idea}
            columns={columns}
            statuses={statuses}
            tagLabels={tagLabels}
            autoTagLabels={autoTagLabels}
            leadingVoteCount={leadingVoteCount}
            active={idea.id === openIdeaId}
            onOpen={onOpen}
          />
        ))}
      </TableBody>
    </Table>
  );
};

export default IdeaTable;
