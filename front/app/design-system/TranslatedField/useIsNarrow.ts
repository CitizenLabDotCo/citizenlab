import { RefObject, useEffect, useState } from 'react';

// Figma Translated field · narrow: under this width the picker and the count
// move above the field. No token holds it.
export const NARROW_FIELD_WIDTH = 400;

// Whether the element is narrower than the narrow field width. False until it
// is measured, and where the browser cannot measure (tests).
const useIsNarrow = (ref: RefObject<HTMLElement>) => {
  const [isNarrow, setIsNarrow] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element || typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(([entry]) =>
      setIsNarrow(entry.contentRect.width < NARROW_FIELD_WIDTH)
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);

  return isNarrow;
};

export default useIsNarrow;
