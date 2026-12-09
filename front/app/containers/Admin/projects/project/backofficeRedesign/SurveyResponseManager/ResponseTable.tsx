import React from 'react';

import Table, {
  ColumnHeader,
  TableBody,
  TableHeader,
  useVirtualRows,
} from 'design-system/Table';

import { IFlatCustomField } from 'api/custom_fields/types';
import { IIdeaData, Sort } from 'api/ideas/types';

import useLocalize from 'hooks/useLocalize';

import { useIntl } from 'utils/cl-intl';
import { getSortDirection } from 'utils/paginationUtils';

import {
  AI_ATTRIBUTE_LABELS,
  AiAttributeColumn,
} from '../InputManager/aiAttributes';
import headerSelectionHandler, {
  allSelectedState,
} from '../InputManager/headerSelection';
import LoadingMore from '../InputManager/LoadingMore';
import inputManagerMessages from '../InputManager/messages';

import messages from './messages';
import QuestionColumnsMenu from './QuestionColumnsMenu';
import ResponseRow from './ResponseRow';
import 'design-system/tokens.css';

const SUBMITTED_SORT = 'new';
// Answers share the width left by the other columns; past their minimum,
// the list scrolls sideways.
const ANSWER_COLUMN_MIN_WIDTH = 160;
const ATTRIBUTE_COLUMN_WIDTH = 128;

interface Props {
  // The responses loaded so far; more load as the list is scrolled.
  responses: IIdeaData[];
  questions: IFlatCustomField[];
  /** What Auto-tag found out, offered as columns. */
  attributeColumns: AiAttributeColumn[];
  columns: string[];
  onChangeColumns: (columns: string[]) => void;
  sort: Sort;
  onSort: (sort: Sort) => void;
  selectedIds: Set<string>;
  onSelectShown: (shownIds: string[], tickedIds: Set<string>) => void;
  total: number | undefined;
  onSelectAll: () => void;
  onClearSelection: () => void;
  openResponseId: string | undefined;
  onOpen: (responseId: string) => void;
  onLoadMore: () => void;
  isLoadingMore: boolean;
}

const ResponseTable = ({
  responses,
  questions,
  attributeColumns,
  columns,
  onChangeColumns,
  sort,
  onSort,
  selectedIds,
  onSelectShown,
  total,
  onSelectAll,
  onClearSelection,
  openResponseId,
  onOpen,
  onLoadMore,
  isLoadingMore,
}: Props) => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const shownQuestions = questions.filter((question) =>
    columns.includes(question.key)
  );
  const shownAttributes = attributeColumns.filter((column) =>
    columns.includes(column)
  );
  const sortedBySubmission = sort.replace(/^-/, '') === SUBMITTED_SORT;
  // The response open in the side panel stays in view.
  const { indexes, scrollArea } = useVirtualRows({
    ids: responses.map((response) => response.id),
    onNearEnd: onLoadMore,
    activeId: openResponseId,
  });
  const shownResponses = indexes.map((index) => ({
    index,
    response: responses[index],
  }));
  const shownIds = shownResponses.map(({ response }) => response.id);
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
      aria-label={formatMessage(messages.responses)}
      keyboardNavigationBehavior="tab"
      scrollArea={scrollArea}
      footer={<LoadingMore isLoading={isLoadingMore} />}
      selection={{
        selectedKeys: shownIds.filter((id) => selectedIds.has(id)),
        onSelectionChange: handleSelection,
        allSelected: allSelectedState(selectedIds, total),
        selectAll: formatMessage(inputManagerMessages.selectAllTerms, {
          inputTerm: 'response',
          count: total ?? responses.length,
        }),
        selectRow: formatMessage(inputManagerMessages.selectTerm, {
          inputTerm: 'response',
        }),
      }}
    >
      <TableHeader
        addColumn={
          <QuestionColumnsMenu
            questions={questions}
            attributeColumns={attributeColumns}
            columns={columns}
            onChange={onChangeColumns}
          />
        }
      >
        <ColumnHeader
          id="respondent"
          isRowHeader
          defaultWidth={200}
          minWidth={160}
          showChevron={false}
        >
          {formatMessage(messages.respondentColumn)}
        </ColumnHeader>
        <ColumnHeader
          id="submitted"
          defaultWidth={176}
          showChevron={false}
          sortDirection={
            sortedBySubmission ? getSortDirection(sort) : undefined
          }
          sortAction={{
            label: formatMessage(messages.orderBySubmitted),
            onPress: () =>
              onSort(sort === SUBMITTED_SORT ? '-new' : SUBMITTED_SORT),
          }}
        >
          {formatMessage(messages.submittedColumn)}
        </ColumnHeader>
        <ColumnHeader id="channel" defaultWidth={128} showChevron={false}>
          {formatMessage(inputManagerMessages.channelColumn)}
        </ColumnHeader>
        <ColumnHeader id="tags" defaultWidth={240} showChevron={false}>
          {formatMessage(inputManagerMessages.tagsColumn)}
        </ColumnHeader>
        {shownAttributes.map((column) => (
          <ColumnHeader
            key={column}
            id={column}
            defaultWidth={ATTRIBUTE_COLUMN_WIDTH}
            showChevron={false}
          >
            {formatMessage(AI_ATTRIBUTE_LABELS[column])}
          </ColumnHeader>
        ))}
        {shownQuestions.map((question) => (
          <ColumnHeader
            key={question.key}
            id={question.key}
            defaultWidth="1fr"
            minWidth={ANSWER_COLUMN_MIN_WIDTH}
            showChevron={false}
          >
            {localize(question.title_multiloc)}
          </ColumnHeader>
        ))}
      </TableHeader>
      <TableBody>
        {shownResponses.map(({ index, response }) => (
          <ResponseRow
            key={response.id}
            index={index}
            response={response}
            columns={shownQuestions}
            attributeColumns={shownAttributes}
            active={response.id === openResponseId}
            onOpen={() => onOpen(response.id)}
          />
        ))}
      </TableBody>
    </Table>
  );
};

export default ResponseTable;
