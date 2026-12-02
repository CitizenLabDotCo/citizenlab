import { useCallback } from 'react';

import { useEditor, SerializedNodes } from '@craftjs/core';

import useUpdateReportLayout from 'api/report_layout/useUpdateReportLayout';

import { useReportContext } from '../context/ReportContext';

interface Options {
  onSuccess?: (savedNodes: SerializedNodes) => void;
  onError?: () => void;
}

// Shared by the Save button, the save before printing and the settings panel.
const useSaveReport = (
  reportId: string,
  setSaved: (savedNodes: SerializedNodes) => void
) => {
  const { query } = useEditor();
  const { projectId } = useReportContext();
  const { mutate: updateReportLayout, isPending } = useUpdateReportLayout();

  // Stable, so an effect can depend on it without tearing itself down.
  const save = useCallback(
    ({ onSuccess, onError }: Options = {}) => {
      const nodesToSave = query.getSerializedNodes();

      updateReportLayout(
        { id: reportId, craftjs_json: nodesToSave, projectId },
        {
          onSuccess: () => {
            setSaved(nodesToSave);
            onSuccess?.(nodesToSave);
          },
          onError,
        }
      );
    },
    [query, updateReportLayout, reportId, projectId, setSaved]
  );

  return { save, isPending };
};

export default useSaveReport;
