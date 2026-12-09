import { Selection } from 'design-system/types';

interface Params {
  // The rows the table holds: only those in view.
  shownIds: string[];
  selectedIds: Set<string>;
  onSelectShown: (shownIds: string[], tickedIds: Set<string>) => void;
  onSelectAll: () => void;
  onClearSelection: () => void;
}

// The header checkbox acts on every input that matches the filters, not only
// the rows in view, so the selection bar needs no separate "Select all".
const headerSelectionHandler =
  ({
    shownIds,
    selectedIds,
    onSelectShown,
    onSelectAll,
    onClearSelection,
  }: Params) =>
  (keys: Selection) => {
    if (keys === 'all') {
      onSelectShown(shownIds, new Set(shownIds));
      onSelectAll();
      return;
    }

    const ids = [...keys].map(String);
    const allShownWereSelected =
      shownIds.length > 1 && shownIds.every((id) => selectedIds.has(id));

    // Unticking a single row never empties a full list, only the header does.
    if (ids.length === 0 && allShownWereSelected) {
      onClearSelection();
      return;
    }

    onSelectShown(shownIds, new Set(ids));
  };

export default headerSelectionHandler;
