import { useEffect, useRef } from 'react';

import { useEditor, SerializedNodes } from '@craftjs/core';

import useReportChat from 'api/report_chat/useReportChat';
import useReportLayout from 'api/report_layout/useReportLayout';

import useFeatureFlag from 'hooks/useFeatureFlag';

interface Props {
  reportId: string;
  setSaved: (savedNodes: SerializedNodes) => void;
}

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
