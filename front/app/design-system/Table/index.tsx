import React, { ReactNode, useEffect, useState } from 'react';

import {
  Key,
  ResizableTableContainer,
  Selection,
  Table as AriaTable,
} from 'react-aria-components';

import MeasureRowContext from './MeasureRowContext';
import SelectionLabelsContext, {
  SelectionLabels,
} from './SelectionLabelsContext';
import styles from './Table.module.css';
import { VirtualRows } from './useVirtualRows';
import '../tokens.css';

export { TableBody } from 'react-aria-components';
export type { Selection } from 'react-aria-components';
export { default as TableHeader } from './TableHeader';
export { default as ColumnHeader } from './ColumnHeader';
export { default as ColumnMenu } from './ColumnMenu';
export { default as Row } from './Row';
export { default as Cell } from './Cell';
export { default as useVirtualRows } from './useVirtualRows';

type TableSelection = SelectionLabels & {
  // Keys of the rendered rows only: React Aria counts any key towards select-all.
  selectedKeys: Iterable<Key>;
  // 'all' means every rendered row.
  onSelectionChange: (keys: Selection) => void;
  // A row that isn't ticked shows its box only on hover or focus, even while
  // other rows are ticked. By default every box shows once a row is ticked.
  boxesOnHover?: boolean;
};

type TableProps = {
  // TableHeader and TableBody.
  children: ReactNode;
  'aria-label': string;
  // Tab when cells hold editors, so Tab moves between them.
  keyboardNavigationBehavior?: 'tab';
  // Adds a checkbox column. The labels are the app's, because React Aria
  // translates its own into fewer languages.
  selection?: TableSelection;
  // The table fills its parent's height and scrolls both ways inside it, with
  // the header and the first column pinned. From useVirtualRows, which renders
  // only the rows in view.
  scrollArea?: VirtualRows['scrollArea'];
  // Under the last row, inside the scroll area: e.g. while more rows load.
  footer?: ReactNode;
  // `wrap`: cells sit at the top of their row and text runs over lines of
  // 18, so a row grows with its longest cell; a one-line row stays 37 high.
  rowLayout?: 'line' | 'wrap';
};

const hasSameKeys = (selection: Selection, keys: Set<Key>) =>
  selection !== 'all' &&
  selection.size === keys.size &&
  [...keys].every((key) => selection.has(key));

// The container is what makes React Aria apply the column widths.
const Table = ({
  children,
  'aria-label': ariaLabel,
  keyboardNavigationBehavior,
  selection,
  scrollArea,
  footer,
  rowLayout = 'line',
}: TableProps) => {
  const [reported, setReported] = useState<Selection | null>(null);
  const scrollRef = scrollArea?.ref;

  // Once scrolled sideways, a hairline marks where the pinned columns end.
  // Set on the element, so scrolling doesn't render the rows again.
  useEffect(() => {
    const area = scrollRef?.current;
    if (!area) return;

    const mark = () =>
      area.toggleAttribute('data-scrolled-x', area.scrollLeft > 0);
    mark();
    area.addEventListener('scroll', mark, { passive: true });
    return () => area.removeEventListener('scroll', mark);
  }, [scrollRef]);
  const keys = new Set(selection?.selectedKeys);
  // Shift-click ranges start from an anchor that React Aria keeps on the
  // selection it reported, so hand that one back while the keys still match.
  const selectedKeys =
    reported && hasSameKeys(reported, keys) ? reported : keys;

  const table = (
    <SelectionLabelsContext.Provider
      value={
        selection
          ? {
              selectAll: selection.selectAll,
              selectRow: selection.selectRow,
              allSelected: selection.allSelected,
            }
          : null
      }
    >
      <AriaTable
        className={
          rowLayout === 'wrap' ? `${styles.table} ${styles.wrap}` : styles.table
        }
        aria-label={ariaLabel}
        keyboardNavigationBehavior={keyboardNavigationBehavior}
        selectionMode={selection ? 'multiple' : undefined}
        selectionBehavior="toggle"
        data-boxes-on-hover={selection?.boxesOnHover || undefined}
        selectedKeys={selection ? selectedKeys : undefined}
        onSelectionChange={(next) => {
          setReported(next);
          selection?.onSelectionChange(next);
        }}
      >
        {children}
      </AriaTable>
    </SelectionLabelsContext.Provider>
  );

  if (!scrollArea) {
    return (
      <ResizableTableContainer className={styles.container}>
        {table}
      </ResizableTableContainer>
    );
  }

  const { ref, rowSpace, measureRow } = scrollArea;

  return (
    <ResizableTableContainer
      ref={ref}
      className={styles.scrollArea}
      data-selectable={!!selection || undefined}
    >
      {/* Takes the room of the rows that aren't rendered. */}
      <div
        style={{ paddingTop: rowSpace.before, paddingBottom: rowSpace.after }}
      >
        <MeasureRowContext.Provider value={measureRow}>
          {table}
        </MeasureRowContext.Provider>
      </div>
      {footer}
    </ResizableTableContainer>
  );
};

export default Table;
