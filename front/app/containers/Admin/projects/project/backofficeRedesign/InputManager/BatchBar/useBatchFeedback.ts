import { RefObject, useEffect, useState } from 'react';

import { ActionStatusState } from 'design-system/ActionStatus';

export interface BatchFeedback {
  state: ActionStatusState;
  message: string;
}

const DONE_VISIBLE_MS = 3000;

// The status takes focus when it replaces the batch bar. When it goes, focus
// would drop to the page, so it moves to the toolbar's first control. Focus the
// manager has since moved elsewhere is left alone.
const refocus = (toolbar: RefObject<HTMLElement>) =>
  requestAnimationFrame(() => {
    const active = document.activeElement;
    if (active && active !== document.body) return;
    toolbar.current?.querySelector<HTMLElement>('button')?.focus();
  });

// Lives above the selection bar, so a result stays readable after a delete
// clears the selection.
const useBatchFeedback = (toolbar: RefObject<HTMLElement>) => {
  const [feedback, setFeedback] = useState<BatchFeedback>();

  const hide = () => {
    setFeedback(undefined);
    refocus(toolbar);
  };

  useEffect(() => {
    if (feedback?.state !== 'done') return;

    const timeout = setTimeout(() => {
      setFeedback(undefined);
      refocus(toolbar);
    }, DONE_VISIBLE_MS);
    return () => clearTimeout(timeout);
  }, [feedback, toolbar]);

  return { feedback, setFeedback, dismiss: hide };
};

export default useBatchFeedback;
