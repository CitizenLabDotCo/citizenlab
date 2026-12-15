import {
  RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';

import {
  elementScroll,
  observeElementOffset,
  observeElementRect,
  Range,
  Virtualizer,
  VirtualizerOptions,
} from '@tanstack/react-virtual';

// The header row is Size 32; a row is a Size 36 cell and its hairline.
const HEADER_HEIGHT = 32;
const ROW_HEIGHT = 37;
const OVERSCAN = 10;
// Rows are rendered in blocks of this many.
const BLOCK = 10;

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

// The rows to render: those in view and `overscan` more on each side, widened
// to whole blocks. React Aria renders every row of the table again when its
// rows change, so the set should change every few hundred pixels of scrolling,
// not at every row.
export const blockRange = ({
  startIndex,
  endIndex,
  overscan,
  count,
}: Range) => {
  if (count === 0) return [];

  const start = Math.max(
    0,
    Math.floor((startIndex - overscan) / BLOCK) * BLOCK
  );
  const end = Math.min(
    count - 1,
    Math.ceil((endIndex + overscan + 1) / BLOCK) * BLOCK - 1
  );
  return Array.from({ length: end - start + 1 }, (_, index) => start + index);
};

// What the table shows: the rendered rows and the room around them.
const shownRows = (virtualizer: Virtualizer<HTMLDivElement, Element>) => {
  const items = virtualizer.getVirtualItems();
  const first = items.at(0);
  const last = items.at(-1);
  const before = first ? first.start - HEADER_HEIGHT : 0;
  const after = last ? virtualizer.getTotalSize() - last.end : 0;
  return `${first?.index}:${last?.index}:${before}:${after}`;
};

// Renders only the rows in and around the view of a Table with a `scrollArea`,
// so long lists stay fast. Rows are measured as they render.
//
// Unlike `useVirtualizer`, which renders again at every step of a scroll, this
// renders again only when the rows to show change. Every render of the table
// renders all its rows again in React Aria, which made scrolling stutter.
const useVirtualRows = ({
  ids,
  onNearEnd,
  nearEnd = OVERSCAN,
  activeId,
}: Params): VirtualRows => {
  const ref = useRef<HTMLDivElement>(null);
  const [{ listeners, subscribe }] = useState(() => {
    const listeners = new Set<() => void>();
    const subscribe = (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    };
    return { listeners, subscribe };
  });
  const options: VirtualizerOptions<HTMLDivElement, Element> = {
    count: ids.length,
    getScrollElement: () => ref.current,
    getItemKey: (index) => ids[index],
    estimateSize: () => ROW_HEIGHT,
    scrollToFn: elementScroll,
    observeElementRect,
    observeElementOffset,
    paddingStart: HEADER_HEIGHT,
    // Keeps a row scrolled into view clear of the pinned header.
    scrollPaddingStart: HEADER_HEIGHT,
    overscan: OVERSCAN,
    rangeExtractor: blockRange,
    onChange: () => listeners.forEach((listener) => listener()),
  };
  const [virtualizer] = useState(() => new Virtualizer(options));
  virtualizer.setOptions(options);
  useSyncExternalStore(subscribe, () => shownRows(virtualizer));

  // The scroll area is a DOM element: the virtualizer watches its size and
  // scrolling, and its rows' sizes, as `useVirtualizer` does.
  useEffect(() => virtualizer._didMount(), [virtualizer]);
  useLayoutEffect(() => virtualizer._willUpdate());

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
