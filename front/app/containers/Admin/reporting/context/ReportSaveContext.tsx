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

// One save for the whole builder. The Save button, the save before printing, the
// template seeding and the settings panel closing all write the same report, so
// they share one request in flight: with a mutation each, neither could see that
// another was already saving, and the slower response would decide what the editor
// believes it has stored.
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
