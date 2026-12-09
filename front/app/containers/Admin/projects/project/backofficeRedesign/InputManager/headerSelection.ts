import { Selection } from 'design-system/types';

interface Params {
  // The rows the table holds: only those in view.
  shownIds: string[];
  selectedIds: Set<string>;
  // How many inputs match the filters, when the table holds only part of
  // them. A press on a part-ticked header then ticks the rest.
  total?: number;
  onSelectShown: (shownIds: string[], tickedIds: Set<string>) => void;
  onSelectAll: () => void;
  onClearSelection: () => void;
}

// What the header checkbox shows for a list the table holds only part of:
// ticked only once every filtered input is.
export const allSelectedState = (
  selectedIds: Set<string>,
  total: number | undefined
) => {
  if (selectedIds.size === 0) return 'none';
  return total !== undefined && selectedIds.size >= total ? 'all' : 'some';
};

// The header checkbox acts on every input that matches the filters, not only
// the rows in view, so the selection bar needs no separate "Select all".
const headerSelectionHandler =
  ({
    shownIds,
    selectedIds,
    total,
    onSelectShown,
    onSelectAll,
    onClearSelection,
  }: Params) =>
  (keys: Selection) => {
    const selectAll = () => {
      onSelectShown(shownIds, new Set(shownIds));
      onSelectAll();
    };

    if (keys === 'all') {
      selectAll();
      return;
    }

    const ids = [...keys].map(String);
    const allShownWereSelected =
      shownIds.length > 1 && shownIds.every((id) => selectedIds.has(id));

    // Unticking a single row never empties a full list, only the header does.
    // The header empties the list once all of it is ticked, and ticks the
    // rest while only part is.
    if (ids.length === 0 && allShownWereSelected) {
      if (
        total === undefined ||
        allSelectedState(selectedIds, total) === 'all'
      ) {
        onClearSelection();
      } else {
        selectAll();
      }
      return;
    }

    onSelectShown(shownIds, new Set(ids));
  };

export default headerSelectionHandler;
