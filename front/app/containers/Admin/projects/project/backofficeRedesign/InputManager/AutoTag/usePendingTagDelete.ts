import { useCallback, useEffect, useRef, useState } from 'react';

// How long a deleted tag can be brought back.
export const UNDO_FOR = 6000;

export interface PendingDelete {
  id: string;
  name: string;
}

// `keepalive`: the page is closing, so the request must outlive it.
type DeleteTag = (id: string, keepalive: boolean) => void;

/**
 * Deletes a tag at once in the screen, and only on the server once the Undo
 * window is over, so Undo has nothing to restore. Deleting another tag,
 * leaving the screen, or hiding or closing the page ends the window early.
 */
const usePendingTagDelete = (deleteTag: DeleteTag) => {
  const [pending, setPending] = useState<PendingDelete | null>(null);
  const pendingRef = useRef<PendingDelete | null>(null);
  const timer = useRef<number>();
  const deleteRef = useRef(deleteTag);
  deleteRef.current = deleteTag;

  // Stable: they only read refs, so the page listeners can use them.
  const send = useCallback((keepalive: boolean) => {
    window.clearTimeout(timer.current);
    if (pendingRef.current) deleteRef.current(pendingRef.current.id, keepalive);
    pendingRef.current = null;
  }, []);

  const commit = useCallback(
    (keepalive = false) => {
      send(keepalive);
      setPending(null);
    },
    [send]
  );

  const remove = (tag: PendingDelete) => {
    commit();
    pendingRef.current = tag;
    setPending(tag);
    timer.current = window.setTimeout(() => commit(), UNDO_FOR);
  };

  const undo = () => {
    window.clearTimeout(timer.current);
    pendingRef.current = null;
    setPending(null);
  };

  // A reload or a closed tab never unmounts React, so the page's own events
  // send the delete. A hidden page may never come back (mobile browsers drop
  // it without `pagehide`).
  useEffect(() => {
    // The page can come back from the back-forward cache: the row goes too.
    const sendOnLeave = () => commit(true);
    const sendOnHide = () => {
      if (document.visibilityState === 'hidden') sendOnLeave();
    };
    window.addEventListener('pagehide', sendOnLeave);
    document.addEventListener('visibilitychange', sendOnHide);

    return () => {
      window.removeEventListener('pagehide', sendOnLeave);
      document.removeEventListener('visibilitychange', sendOnHide);
      send(false);
    };
  }, [send, commit]);

  return { pending, remove, undo };
};

export default usePendingTagDelete;
