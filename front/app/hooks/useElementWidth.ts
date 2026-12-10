import { useCallback, useEffect, useRef, useState } from 'react';

// The width of an element, kept up to date as it resizes. 0 until it is measured.
// useContainerWidthAndHeight measures only once, when the element mounts.
const useElementWidth = <T extends HTMLElement>() => {
  const [width, setWidth] = useState(0);
  const observer = useRef<ResizeObserver | null>(null);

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

  useEffect(() => () => observer.current?.disconnect(), []);

  return { width, ref };
};

export default useElementWidth;
