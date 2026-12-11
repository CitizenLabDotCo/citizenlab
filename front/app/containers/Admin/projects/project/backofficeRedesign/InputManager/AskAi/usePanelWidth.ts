import { useState } from 'react';

const STORAGE_KEY = 'gv-ask-ai-width';
export const MIN_WIDTH = 384;
export const MAX_WIDTH = 640;
const DEFAULT_WIDTH = 448;

const storedWidth = () => {
  try {
    const width = Number(window.localStorage.getItem(STORAGE_KEY));
    return width >= MIN_WIDTH && width <= MAX_WIDTH ? width : DEFAULT_WIDTH;
  } catch {
    return DEFAULT_WIDTH;
  }
};

// The width of the chat beside the list, kept in the browser for next time.
const usePanelWidth = () => {
  const [width, setWidth] = useState(storedWidth);

  const changeWidth = (next: number) => {
    setWidth(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, String(next));
    } catch {
      // Without storage, the width lasts until the page is left.
    }
  };

  return [width, changeWidth] as const;
};

export default usePanelWidth;
