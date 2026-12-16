import { useCallback, useRef, useState } from 'react';

// The width of an element, kept up to date as it resizes. 0 until it is measured.
// useContainerWidthAndHeight measures only once, when the element mounts.
// useResizeDetector (react-resize-detector) follows a swap to another element only on the
// next render, and Calm's Impact stats layout redraws its list as a new element when its
// size changes.
const useElementWidth = <T extends HTMLElement>() => {
  const [width, setWidth] = useState(0);
  const observer = useRef<ResizeObserver | null>(null);

  // React calls this with null on unmount, which disconnects. No effect cleanup: StrictMode
  // runs one after mount without calling the ref again, which would stop the measuring.
  const ref = useCallback((element: T | null) => {
    observer.current?.disconnect();
    observer.current = null;
    if (!element) return;

    setWidth(element.getBoundingClientRect().width);
    if (typeof ResizeObserver === 'undefined') return;

    observer.current = new ResizeObserver(([entry]) => {
      setWidth(entry.contentRect.width);
    });
    observer.current.observe(element);
  }, []);

  return { width, ref };
};

export default useElementWidth;
