import { useEffect, useRef } from 'react';

import { useEditor, SerializedNodes } from '@craftjs/core';

import useReportChat from 'api/report_chat/useReportChat';
import useReportLayout from 'api/report_layout/useReportLayout';

import useFeatureFlag from 'hooks/useFeatureFlag';

interface Props {
  reportId: string;
  setSaved: (savedNodes: SerializedNodes) => void;
}

// A turn that changed the report wrote a new layout server-side, so the editor has
// to be told.
//
// This watches from outside the right-hand rail. The chat panel is swapped out for
// the widget settings whenever a widget is selected, and a turn that finished while
// it was away left the editor holding the nodes from before the run — which the
// next save then wrote back over the generated report.
const GeneratedLayoutWatcher = ({ reportId, setSaved }: Props) => {
  const llmReportingEnabled = useFeatureFlag({ name: 'llm_reporting' });
  const { actions } = useEditor();
  const { data: chat } = useReportChat(reportId, {
    enabled: llmReportingEnabled,
  });
  const { refetch: refetchLayout } = useReportLayout(reportId);

  const pending = chat?.data.attributes.pending ?? false;
  const turns = chat?.data.attributes.turns ?? [];
  const lastTurn = turns.at(-1);

  // Only a turn seen running counts, and only one that actually changed something:
  // pulling the stored layout after a turn that just answered a question would
  // throw away edits the admin has not saved.
  const watchedTurnRef = useRef(false);

  useEffect(() => {
    if (pending) {
      watchedTurnRef.current = true;
      return;
    }
    if (!watchedTurnRef.current) return;
    watchedTurnRef.current = false;
    if (!lastTurn?.changed_layout) return;

    refetchLayout().then(({ data }) => {
      const craftjsJson = data?.data.attributes.craftjs_json;
      if (!craftjsJson) return;

      actions.deserialize(craftjsJson);
      setSaved(craftjsJson);
    });
  }, [pending, lastTurn, refetchLayout, actions, setSaved]);

  return null;
};

export default GeneratedLayoutWatcher;
