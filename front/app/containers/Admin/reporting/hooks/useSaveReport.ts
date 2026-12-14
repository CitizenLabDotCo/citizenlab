import { useCallback } from 'react';

import { useEditor, SerializedNodes } from '@craftjs/core';

import useUpdateReportLayout from 'api/report_layout/useUpdateReportLayout';

import { useReportContext } from '../context/ReportContext';

interface Options {
  onSuccess?: (savedNodes: SerializedNodes) => void;
  onError?: () => void;
}

const useSaveReport = (
  reportId: string,
  setSaved: (savedNodes: SerializedNodes) => void
) => {
  const { query } = useEditor();
  const { projectId } = useReportContext();
  const { mutate: updateReportLayout, isPending } = useUpdateReportLayout();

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
