import { RefCallback, useLayoutEffect, useRef } from 'react';

// A text area that grows with its text instead of scrolling inside. Call fit
// on every change, before the value comes back as a prop.
const useFitToContent = (
  value: string | undefined,
  inputRef?: RefCallback<HTMLTextAreaElement>
) => {
  const ref = useRef<HTMLTextAreaElement | null>(null);

  const fit = () => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    const borders = el.offsetHeight - el.clientHeight;
    el.style.height = `${el.scrollHeight + borders}px`;
  };

  useLayoutEffect(fit, [value]);

  // The box measures itself through ref; a caller's inputRef gets the same element.
  const setRef = (el: HTMLTextAreaElement | null) => {
    ref.current = el;
    inputRef?.(el);
  };

  return { fit, setRef };
};

export default useFitToContent;
