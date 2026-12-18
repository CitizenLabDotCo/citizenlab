import React, { useEffect, useRef } from 'react';

import { hideOthers } from 'aria-hidden';
import { FocusOn } from 'react-focus-on';

interface Props {
  enabled?: boolean;
  children: React.ReactNode;
}

const APP_ROOT_ID = 'app';
// FocusOn's own marker: its stylesheet makes marked nodes click-through, and
// sharing it keeps the counts right when a FocusOn modal opens inside the view.
const HIDDEN_MARKER = 'data-focus-on-hidden';

// Everything inside the app root is beneath a full-page view. Layers rendered
// at body level (design-system modals, Intercom, toasts) sit above it. Focus on
// the body itself means nothing has focus, which the lock handles as usual.
const isBeneath = (element: HTMLElement) =>
  element === document.body ||
  !!document.getElementById(APP_ROOT_ID)?.contains(element);

// Focus lock for a view that covers the whole page, such as the form builder.
// Like FocusOn it keeps focus and scrolling inside the view and hides the page
// beneath from assistive technology, but a layer above it keeps working: a
// modal or Intercom popup opened over the view can be clicked, typed into and
// closed.
const FullPageFocusOn = ({ enabled = true, children }: Props) => {
  const lockRef = useRef<HTMLElement>(null);

  // Hides the page beneath for as long as the lock is on. FocusOn's own
  // isolation would hide every node outside the lock, body-level layers too.
  useEffect(() => {
    const appRoot = document.getElementById(APP_ROOT_ID);
    if (!enabled || !lockRef.current || !appRoot) return;

    return hideOthers(lockRef.current, appRoot, HIDDEN_MARKER);
  }, [enabled]);

  return (
    <FocusOn
      ref={lockRef}
      enabled={enabled}
      noIsolation
      // Despite its name, FocusOn hands this to react-focus-lock as the
      // whitelist: the lock only reclaims focus that lands beneath the view.
      shouldIgnore={isBeneath}
    >
      {children}
    </FocusOn>
  );
};

export default FullPageFocusOn;
