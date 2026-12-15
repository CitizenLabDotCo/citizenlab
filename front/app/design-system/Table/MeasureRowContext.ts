import { createContext } from 'react';

// Set when the table renders only the rows in view, so each row reports its height.
const MeasureRowContext = createContext<
  ((row: HTMLTableRowElement | null) => void) | null
>(null);

export default MeasureRowContext;
