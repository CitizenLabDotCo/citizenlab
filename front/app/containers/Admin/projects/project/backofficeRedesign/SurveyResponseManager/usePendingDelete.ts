import { MutableRefObject, useEffect, useRef, useState } from 'react';

import { useQueryClient } from '@tanstack/react-query';

import {
  deleteIdeas,
  invalidateAfterIdeaDelete,
} from 'api/ideas/useDeleteIdea';

export const UNDO_WINDOW_MS = 8000;

interface Pending {
  ids: string[];
  timeout: ReturnType<typeof setTimeout>;
}

type PendingRef = MutableRefObject<Pending | undefined>;

const takePending = (pending: PendingRef) => {
  const current = pending.current;
  if (!current) return undefined;

  clearTimeout(current.timeout);
  pending.current = undefined;
  return current.ids;
};

interface Params {
  onDeleted?: (ids: string[]) => void;
  onFailed: (ids: string[]) => void;
}

// A delete waits a few seconds before it is sent, so it can be undone.
// Leaving the manager or closing the page sends it straight away.
const usePendingDelete = ({ onDeleted, onFailed }: Params) => {
  const queryClient = useQueryClient();
  const pending = useRef<Pending>();
  const [pendingIds, setPendingIds] = useState<string[]>([]);
  // Deleted inputs stay hidden: the list only drops them once it has refetched.
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(new Set());

  // The timer fires after later renders, so it calls the latest callbacks.
  const callbacks = useRef({ onDeleted, onFailed });
  callbacks.current = { onDeleted, onFailed };

  const unhide = (ids: string[]) =>
    setHiddenIds((current) => {
      const next = new Set(current);
      ids.forEach((id) => next.delete(id));
      return next;
    });

  const send = async (ids: string[]) => {
    try {
      await deleteIdeas(ids);
    } catch {
      unhide(ids);
      callbacks.current.onFailed(ids);
      return;
    }

    invalidateAfterIdeaDelete(queryClient, ids);
    callbacks.current.onDeleted?.(ids);
  };

  const commit = () => {
    const ids = takePending(pending);
    setPendingIds([]);
    if (ids) send(ids);
  };

  // A second delete within the window sends the first one right away.
  const schedule = (ids: string[]) => {
    commit();
    pending.current = { ids, timeout: setTimeout(commit, UNDO_WINDOW_MS) };
    setPendingIds(ids);
    setHiddenIds((current) => new Set([...current, ...ids]));
  };

  const undo = () => {
    const ids = takePending(pending);
    setPendingIds([]);
    if (ids) unhide(ids);
  };

  useEffect(() => {
    const sendOnPageHide = () => {
      const ids = takePending(pending);
      // The page is closing: there is nowhere to report a failure.
      if (ids) deleteIdeas(ids, { keepalive: true }).catch(() => {});
    };
    window.addEventListener('pagehide', sendOnPageHide);

    return () => {
      window.removeEventListener('pagehide', sendOnPageHide);

      const ids = takePending(pending);
      if (!ids) return;
      deleteIdeas(ids)
        .then(() => invalidateAfterIdeaDelete(queryClient, ids))
        // The manager is gone, so there is nowhere left to report a failure.
        .catch(() => {});
    };
  }, [queryClient]);

  return { pendingIds, hiddenIds, schedule, undo, commit };
};

export default usePendingDelete;
