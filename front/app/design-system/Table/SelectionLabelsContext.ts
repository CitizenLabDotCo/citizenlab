import { createContext } from 'react';

export type SelectionLabels = {
  selectAll: string;
  selectRow: string;
  // What the header checkbox shows, when the table holds only part of the
  // list. Without it, React Aria works it out from the rows it holds.
  allSelected?: 'all' | 'some' | 'none';
};

// Set when the table has selection on, so the header and rows add their checkboxes.
const SelectionLabelsContext = createContext<SelectionLabels | null>(null);

export default SelectionLabelsContext;
