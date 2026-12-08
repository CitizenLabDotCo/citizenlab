import { useEffect, useRef, useState } from 'react';

// How long a deleted tag can be brought back.
export const UNDO_FOR = 6000;

export interface PendingDelete {
  id: string;
  name: string;
}

/**
 * Deletes a tag at once in the screen, and only on the server once the Undo
 * window is over, so Undo has nothing to restore. Deleting another tag, or
 * leaving the screen, ends the window early.
 */
const usePendingTagDelete = (deleteTag: (id: string) => void) => {
  const [pending, setPending] = useState<PendingDelete | null>(null);
  const pendingRef = useRef<PendingDelete | null>(null);
  const timer = useRef<number>();
  const deleteRef = useRef(deleteTag);
  deleteRef.current = deleteTag;

  const commit = () => {
    window.clearTimeout(timer.current);
    if (pendingRef.current) deleteRef.current(pendingRef.current.id);
    pendingRef.current = null;
    setPending(null);
  };

  const remove = (tag: PendingDelete) => {
    commit();
    pendingRef.current = tag;
    setPending(tag);
    timer.current = window.setTimeout(commit, UNDO_FOR);
  };

  const undo = () => {
    window.clearTimeout(timer.current);
    pendingRef.current = null;
    setPending(null);
  };

  // Leaving the screen deletes the tag waiting for its window to end.
  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      if (pendingRef.current) deleteRef.current(pendingRef.current.id);
    },
    []
  );

  return { pending, remove, undo };
};

export default usePendingTagDelete;
