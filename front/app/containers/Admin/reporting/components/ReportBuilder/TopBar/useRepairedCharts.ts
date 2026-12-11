import { useCallback, useEffect, useRef } from 'react';

import { SerializedNode, useEditor } from '@craftjs/core';

import useReportLayout from 'api/report_layout/useReportLayout';

import { getResolvedName } from 'components/admin/ContentBuilder/resolvedName';

const POLL_MS = 5_000;
const WATCH_MS = 3 * 60_000;

interface Callbacks {
  /** The editor took over at least one repaired chart. */
  onRepaired: () => void;
  /** No repair was seen for a few minutes. */
  onGiveUp: () => void;
}

const pinOf = (node?: SerializedNode) => {
  if (!node || getResolvedName(node) !== 'CustomBlock') return null;

  const { blockId, version } = node.props;
  return typeof blockId === 'string' && typeof version === 'number'
    ? { blockId, version }
    : null;
};

/**
 * A data refresh that meets a chart whose query is outdated starts a repair on
 * the server, which saves the report pinning a new version of that chart. `watch`
 * polls the stored report for a few minutes and moves the editor's charts to
 * those versions.
 *
 * Only pins are touched, and only forwards, so unsaved changes in the editor stay.
 */
const useRepairedCharts = (reportId: string) => {
  const { actions, query } = useEditor();
  const { refetch } = useReportLayout(reportId);
  const timerRef = useRef<number>();

  const stop = useCallback(() => {
    window.clearInterval(timerRef.current);
    timerRef.current = undefined;
  }, []);
  useEffect(() => stop, [stop]);

  const isWatching = useCallback(() => timerRef.current !== undefined, []);

  const watch = useCallback(
    ({ onRepaired, onGiveUp }: Callbacks) => {
      stop();
      const stopAt = Date.now() + WATCH_MS;

      timerRef.current = window.setInterval(async () => {
        if (Date.now() > stopAt) {
          stop();
          return onGiveUp();
        }

        const { data } = await refetch();
        const stored = data?.data.attributes.craftjs_json ?? {};
        const current = query.getSerializedNodes();

        const repaired = Object.entries(stored).filter(([nodeId, node]) => {
          const storedPin = pinOf(node);
          const shownPin = pinOf(current[nodeId]);
          if (!storedPin || !shownPin) return false;
          if (storedPin.blockId !== shownPin.blockId) return false;
          if (storedPin.version <= shownPin.version) return false;

          actions.setProp(nodeId, (props) => {
            props.version = storedPin.version;
          });
          return true;
        });

        if (repaired.length > 0) onRepaired();
      }, POLL_MS);
    },
    [actions, query, refetch, stop]
  );

  return { watch, stop, isWatching };
};

export default useRepairedCharts;
