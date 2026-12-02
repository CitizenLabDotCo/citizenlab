import React, { createContext, useContext } from 'react';

import { SerializedNodes } from '@craftjs/core';

import useSaveReport from '../hooks/useSaveReport';

type ReportSave = ReturnType<typeof useSaveReport>;

const Context = createContext<ReportSave | null>(null);

interface Props {
  reportId: string;
  setSaved: (savedNodes: SerializedNodes) => void;
  children: React.ReactNode;
}

export const ReportSaveProvider = ({ reportId, setSaved, children }: Props) => (
  <Context.Provider value={useSaveReport(reportId, setSaved)}>
    {children}
  </Context.Provider>
);

export const useReportSave = (): ReportSave => {
  const value = useContext(Context);
  if (!value) {
    throw new Error('useReportSave must be used within a ReportSaveProvider');
  }
  return value;
};
