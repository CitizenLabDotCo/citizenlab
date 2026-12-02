import React from 'react';

import { useEditor, ROOT_NODE, SerializedNodes } from '@craftjs/core';

import useFeatureFlag from 'hooks/useFeatureFlag';

import { useReportContext } from 'containers/Admin/reporting/context/ReportContext';

import SettingsWrapper from 'components/admin/ContentBuilder/Settings';

import useSaveReport from '../../../hooks/useSaveReport';
import ChatPanel from '../ChatPanel';
import { WIDGET_TITLES } from '../Widgets';

interface Props {
  reportId: string;
  saved: boolean;
  setSaved: (savedNodes: SerializedNodes) => void;
}

// The right rail is one slot with two occupants: the settings of the widget you
// picked, or — when nothing is picked — the chat about the report as a whole.
// The condition mirrors the one SettingsWrapper uses to decide it has something
// to show; it renders nothing when that is false.
const useHasWidgetSelected = () =>
  useEditor((state, query) => {
    const selectedId: string | undefined = query.getEvent('selected').last();
    if (!selectedId || !state.options.enabled) return { selected: false };

    const node = state.nodes[selectedId];
    return {
      selected: selectedId !== ROOT_NODE && node.data.name !== 'Box',
    };
  }).selected;

// The chat is only for a report about a whole project. A phase report is written
// by hand, so the rail stays the widget settings there.
const ReportBuilderSettings = ({ reportId, saved, setSaved }: Props) => {
  const hasWidgetSelected = useHasWidgetSelected();
  const llmReportingEnabled = useFeatureFlag({ name: 'llm_reporting' });
  const { phaseId } = useReportContext();
  const { save, isPending } = useSaveReport(reportId, setSaved);

  // Closing the panel is how an admin says they are done with a widget, so what
  // they just changed is written then instead of waiting for the Save button. A
  // report with nothing outstanding is left alone, and so is one already being
  // written, so closing the panel twice does not send the same report twice.
  const handleClose = () => {
    if (saved || isPending) return;
    save();
  };

  if (hasWidgetSelected || !llmReportingEnabled || phaseId) {
    return <SettingsWrapper titles={WIDGET_TITLES} onClose={handleClose} />;
  }

  return <ChatPanel reportId={reportId} setSaved={setSaved} />;
};

export default ReportBuilderSettings;
