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
import autoTagMessages from '../InputManager/AutoTag/messages';
import headerSelectionHandler, {
  allSelectedState,
} from '../InputManager/headerSelection';
import LoadingMore from '../InputManager/LoadingMore';
import inputManagerMessages from '../InputManager/messages';

import messages from './messages';
import QuestionColumnsMenu from './QuestionColumnsMenu';
import ResponseRow from './ResponseRow';
import { TAG_COLUMNS } from './tagColumns';
import 'design-system/tokens.css';

const SUBMITTED_SORT = 'new';
// Answers share the width left by the other columns; past their minimum,
// the list scrolls sideways.
const ANSWER_COLUMN_MIN_WIDTH = 160;
const ATTRIBUTE_COLUMN_WIDTH = 128;
const TAG_COLUMN_WIDTH = 160;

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
  const shownTagColumns = TAG_COLUMNS.filter((column) =>
    columns.includes(column)
  );
  // Numbered as in the form: "Q2 · Which park do you visit?".
  const questionLabel = (question: IFlatCustomField) =>
    formatMessage(messages.questionColumn, {
      number: questions.indexOf(question) + 1,
      title: localize(question.title_multiloc),
    });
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
      rowLayout="wrap"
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
          defaultWidth={160}
          minWidth={160}
          showChevron={false}
        >
          {formatMessage(messages.respondentColumn)}
        </ColumnHeader>
        <ColumnHeader id="channel" defaultWidth={124} showChevron={false}>
          {formatMessage(inputManagerMessages.filterSource)}
        </ColumnHeader>
        {shownTagColumns.map((column) => (
          <ColumnHeader
            key={column}
            id={column}
            defaultWidth={TAG_COLUMN_WIDTH}
            showChevron={false}
          >
            {formatMessage(
              column === 'autoTags'
                ? autoTagMessages.autoTags
                : inputManagerMessages.tagsColumn
            )}
          </ColumnHeader>
        ))}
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
            {questionLabel(question)}
          </ColumnHeader>
        ))}
        <ColumnHeader
          id="submitted"
          defaultWidth={136}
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
      </TableHeader>
      <TableBody>
        {shownResponses.map(({ index, response }) => (
          <ResponseRow
            key={response.id}
            index={index}
            response={response}
            columns={shownQuestions}
            attributeColumns={shownAttributes}
            tagColumns={shownTagColumns}
            active={response.id === openResponseId}
            onOpen={() => onOpen(response.id)}
          />
        ))}
      </TableBody>
    </Table>
  );
};

export default ResponseTable;
