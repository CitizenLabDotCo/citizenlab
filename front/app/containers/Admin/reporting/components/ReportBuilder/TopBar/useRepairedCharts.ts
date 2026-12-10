import { useCallback, useEffect, useRef } from 'react';

import { SerializedNode, useEditor } from '@craftjs/core';

import useReportLayout from 'api/report_layout/useReportLayout';

import { getResolvedName } from 'components/admin/ContentBuilder/resolvedName';

const POLL_MS = 5_000;
const WATCH_MS = 3 * 60_000;

const pinOf = (node?: SerializedNode) => {
  if (!node || getResolvedName(node) !== 'CustomBlock') return null;

  const { blockId, version } = node.props;
  return typeof blockId === 'string' && typeof version === 'number'
    ? { blockId, version }
    : null;
};

/**
 * A data refresh that fails on a chart whose query is outdated starts a repair on
 * the server, which saves the report pinning a new version of that chart. The
 * function this returns watches the stored report for a few minutes and moves the
 * editor's charts to those versions.
 *
 * Only pins are touched, and only forwards, so unsaved changes in the editor stay.
 */
const useRepairedCharts = (reportId: string) => {
  const { actions, query } = useEditor();
  const { refetch } = useReportLayout(reportId);
  const timerRef = useRef<number>();

  const stop = useCallback(() => window.clearInterval(timerRef.current), []);
  useEffect(() => stop, [stop]);

  return useCallback(() => {
    stop();
    const stopAt = Date.now() + WATCH_MS;

    timerRef.current = window.setInterval(async () => {
      if (Date.now() > stopAt) return stop();

      const { data } = await refetch();
      const stored = data?.data.attributes.craftjs_json ?? {};
      const current = query.getSerializedNodes();

      Object.entries(stored).forEach(([nodeId, node]) => {
        const repaired = pinOf(node);
        const shown = pinOf(current[nodeId]);
        if (!repaired || !shown) return;
        if (repaired.blockId !== shown.blockId) return;
        if (repaired.version <= shown.version) return;

        actions.setProp(nodeId, (props) => {
          props.version = repaired.version;
        });
      });
    }, POLL_MS);
  }, [actions, query, refetch, stop]);
};

export default useRepairedCharts;
