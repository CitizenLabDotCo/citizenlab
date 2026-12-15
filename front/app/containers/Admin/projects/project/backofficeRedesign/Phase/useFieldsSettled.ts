import { RefObject, useEffect, useState } from 'react';

// How long the fields must keep their height to count as loaded.
const QUIET_MS = 300;
// A slow card never holds the settings back for longer than this.
const MAX_WAIT_MS = 4000;

/**
 * True once the phase's fields above the settings have loaded: nothing in them
 * is still marked busy and their height has stopped changing. Showing the
 * settings before that would draw them under a short placeholder and then push
 * them down as each card arrives.
 */
const useFieldsSettled = (
  fields: RefObject<HTMLElement>,
  key: string | undefined
) => {
  const [settledKey, setSettledKey] = useState<string>();

  useEffect(() => {
    const element = fields.current;
    if (!element || !key || settledKey === key) return;

    const settle = () => setSettledKey(key);
    let quiet: number | undefined;
    const restart = () => {
      window.clearTimeout(quiet);
      if (element.querySelector('[aria-busy="true"]')) return;
      quiet = window.setTimeout(settle, QUIET_MS);
    };

    const observer = new ResizeObserver(restart);
    observer.observe(element);
    restart();
    const cap = window.setTimeout(settle, MAX_WAIT_MS);

    return () => {
      observer.disconnect();
      window.clearTimeout(quiet);
      window.clearTimeout(cap);
    };
  }, [fields, key, settledKey]);

  // Without a saved phase (an event, a phase being created) nothing waits.
  return !key || settledKey === key;
};

export default useFieldsSettled;
