import { RefObject, useEffect, useRef } from 'react';

import { useVirtualizer } from '@tanstack/react-virtual';

// The header row is Size 32; a row is a Size 36 cell and its hairline.
const HEADER_HEIGHT = 32;
const ROW_HEIGHT = 37;
const OVERSCAN = 10;

export type VirtualRows = {
  // Where each rendered row sits in `ids`.
  indexes: number[];
  // For the Table's `scrollArea`.
  scrollArea: {
    ref: RefObject<HTMLDivElement>;
    rowSpace: { before: number; after: number };
    measureRow: (row: HTMLTableRowElement | null) => void;
  };
};

interface Params {
  // The rows' ids, in their order.
  ids: string[];
  // Called when the rendered rows get near the last of `ids`.
  onNearEnd?: () => void;
  // How many rows from the end `onNearEnd` is called.
  nearEnd?: number;
  // A row to bring into view when it changes or appears, such as the one open
  // in a side panel.
  activeId?: string;
}

// Renders only the rows in and around the view of a Table with a `scrollArea`,
// so long lists stay fast. Rows are measured as they render.
const useVirtualRows = ({
  ids,
  onNearEnd,
  nearEnd = OVERSCAN,
  activeId,
}: Params): VirtualRows => {
  const ref = useRef<HTMLDivElement>(null);
  const virtualizer = useVirtualizer({
    count: ids.length,
    getScrollElement: () => ref.current,
    getItemKey: (index) => ids[index],
    estimateSize: () => ROW_HEIGHT,
    paddingStart: HEADER_HEIGHT,
    // Keeps a row scrolled into view clear of the pinned header.
    scrollPaddingStart: HEADER_HEIGHT,
    overscan: OVERSCAN,
  });

  const items = virtualizer.getVirtualItems();
  const first = items.at(0);
  const last = items.at(-1);
  const lastIndex = last?.index ?? -1;

  const nearEndRef = useRef(onNearEnd);
  nearEndRef.current = onNearEnd;
  const isNearEnd = ids.length > 0 && lastIndex >= ids.length - 1 - nearEnd;

  useEffect(() => {
    if (isNearEnd) nearEndRef.current?.();
  }, [isNearEnd, ids.length]);

  // Brought into view when it changes or first loads, but not again when rows
  // above it load or leave, which moves its index.
  const activeIndex = activeId ? ids.indexOf(activeId) : -1;
  const activeIndexRef = useRef(activeIndex);
  activeIndexRef.current = activeIndex;
  const isActiveListed = activeIndex >= 0;
  useEffect(() => {
    if (isActiveListed) virtualizer.scrollToIndex(activeIndexRef.current);
  }, [activeId, isActiveListed, virtualizer]);

  return {
    indexes: items.map((item) => item.index),
    scrollArea: {
      ref,
      rowSpace: {
        before: first ? first.start - HEADER_HEIGHT : 0,
        after: last ? virtualizer.getTotalSize() - last.end : 0,
      },
      measureRow: virtualizer.measureElement,
    },
  };
};

export default useVirtualRows;
