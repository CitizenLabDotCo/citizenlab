import React from 'react';

import Pagination from 'design-system/Pagination';
import Table, {
  ColumnHeader,
  TableBody,
  TableHeader,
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
import headerSelectionHandler from '../InputManager/headerSelection';
import inputManagerMessages from '../InputManager/messages';

import messages from './messages';
import QuestionColumnsMenu from './QuestionColumnsMenu';
import ResponseRow from './ResponseRow';
import styles from './SurveyResponseManager.module.css';
import 'design-system/tokens.css';

const SUBMITTED_SORT = 'new';
const ANSWER_COLUMN_WIDTH = 160;
const ATTRIBUTE_COLUMN_WIDTH = 128;

interface Props {
  responses: IIdeaData[];
  questions: IFlatCustomField[];
  /** What Auto-tag found out, offered as columns. */
  attributeColumns: AiAttributeColumn[];
  columns: string[];
  /** The project's tag names, by id. */
  tagLabels: Map<string, string>;
  onChangeColumns: (columns: string[]) => void;
  sort: Sort;
  onSort: (sort: Sort) => void;
  selectedIds: Set<string>;
  onSelectOnPage: (responseIds: Set<string>) => void;
  total: number | undefined;
  onSelectAll: () => void;
  onClearSelection: () => void;
  openResponseId: string | undefined;
  onOpen: (responseId: string) => void;
  currentPage: number;
  lastPage: number;
  onChangePage: (page: number) => void;
}

const ResponseTable = ({
  responses,
  questions,
  attributeColumns,
  columns,
  tagLabels,
  onChangeColumns,
  sort,
  onSort,
  selectedIds,
  onSelectOnPage,
  total,
  onSelectAll,
  onClearSelection,
  openResponseId,
  onOpen,
  currentPage,
  lastPage,
  onChangePage,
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
  const pageIds = responses.map((response) => response.id);
  const handleSelection = headerSelectionHandler({
    pageIds,
    selectedIds,
    onSelectOnPage,
    onSelectAll,
    onClearSelection,
  });

  return (
    <div>
      <Table
        aria-label={formatMessage(messages.responses)}
        keyboardNavigationBehavior="tab"
        selection={{
          selectedKeys: pageIds.filter((id) => selectedIds.has(id)),
          onSelectionChange: handleSelection,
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
            defaultWidth="1fr"
            minWidth={160}
            showChevron={false}
          >
            {formatMessage(messages.respondentColumn)}
          </ColumnHeader>
          <ColumnHeader
            id="submitted"
            defaultWidth={112}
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
          <ColumnHeader id="tags" defaultWidth={160} showChevron={false}>
            {formatMessage(inputManagerMessages.tagsColumn)}
          </ColumnHeader>
          <ColumnHeader id="autoTags" defaultWidth={160} showChevron={false}>
            {formatMessage(autoTagMessages.autoTags)}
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
              defaultWidth={ANSWER_COLUMN_WIDTH}
              showChevron={false}
            >
              {localize(question.title_multiloc)}
            </ColumnHeader>
          ))}
        </TableHeader>
        <TableBody>
          {responses.map((response) => (
            <ResponseRow
              key={response.id}
              response={response}
              columns={shownQuestions}
              attributeColumns={shownAttributes}
              tagLabels={tagLabels}
              active={response.id === openResponseId}
              onOpen={() => onOpen(response.id)}
            />
          ))}
        </TableBody>
      </Table>
      {lastPage > 1 && (
        <div className={styles.pagination}>
          <Pagination
            page={currentPage}
            pageCount={lastPage}
            onChange={onChangePage}
          />
        </div>
      )}
    </div>
  );
};

export default ResponseTable;
