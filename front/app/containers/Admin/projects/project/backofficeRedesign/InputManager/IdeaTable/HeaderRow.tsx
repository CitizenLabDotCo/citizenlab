import React from 'react';

import { ColumnHeader, TableHeader } from 'design-system/Table';

import { ideaSortValues, Sort } from 'api/ideas/types';

import { useIntl } from 'utils/cl-intl';
import { getSortDirection } from 'utils/paginationUtils';

import { ColumnKey, COLUMNS } from '../columns';
import messages from '../messages';
import useInputTermLabels from '../useInputTermLabels';

import ColumnsMenu from './ColumnsMenu';

interface Props {
  columns: ColumnKey[];
  availableColumns: ColumnKey[];
  onChangeColumns: (columns: ColumnKey[]) => void;
  sort: Sort;
  onSort: (sort: Sort) => void;
}

// Each column fits its usual values on one line; the input's text takes the
// rest of the width. Tags show "+N" for those that don't fit: they hold who
// set each tag and a lock, so they get more room. Columns that don't fit
// scroll sideways.
const COLUMN_WIDTHS: Partial<Record<ColumnKey, number>> = {
  status: 160,
  assignee: 96,
  tags: 240,
  likes: 56,
  published: 112,
  totalVotes: 200,
  totalPicks: 200,
  votes: 80,
  offlineVotes: 80,
  picks: 80,
  offlinePicks: 80,
  comments: 112,
  replied: 96,
  imported: 96,
};
const COLUMN_WIDTH = 120;

const HeaderRow = ({
  columns,
  availableColumns,
  onChangeColumns,
  sort,
  onSort,
}: Props) => {
  const { formatMessage } = useIntl();
  const { capitalizedTerm, inputTerm } = useInputTermLabels();
  const sortedAttribute = sort.replace(/^-/, '');

  const sortDirectionOf = (attribute: Sort) =>
    sortedAttribute === attribute ? getSortDirection(sort) : undefined;

  // A descending order is the plain attribute, an ascending one its "-" form.
  const sortAction = (attribute: Sort, label: string) => ({
    label,
    onPress: () => {
      const ascending = ideaSortValues.find(
        (value) => value === `-${attribute}`
      );
      onSort(sort === attribute && ascending ? ascending : attribute);
    },
  });

  return (
    <TableHeader
      addColumn={
        <ColumnsMenu
          columns={columns}
          availableColumns={availableColumns}
          onChange={onChangeColumns}
        />
      }
    >
      <ColumnHeader
        id="title"
        isRowHeader
        defaultWidth="1fr"
        // Stays readable when the other columns scroll under it.
        minWidth={240}
        sortDirection={sortDirectionOf('title')}
        showChevron={false}
        sortAction={sortAction(
          'title',
          formatMessage(messages.orderByTerm, { inputTerm })
        )}
      >
        {capitalizedTerm}
      </ColumnHeader>
      {columns.map((column) => {
        const { label, sort: columnSort } = COLUMNS[column];
        const columnLabel = formatMessage(label);

        return (
          <ColumnHeader
            key={column}
            id={column}
            defaultWidth={COLUMN_WIDTHS[column] ?? COLUMN_WIDTH}
            showChevron={false}
            sortDirection={columnSort && sortDirectionOf(columnSort)}
            sortAction={
              columnSort &&
              sortAction(
                columnSort,
                formatMessage(messages.orderByColumn, {
                  column: columnLabel,
                })
              )
            }
          >
            {columnLabel}
          </ColumnHeader>
        );
      })}
    </TableHeader>
  );
};

export default HeaderRow;
