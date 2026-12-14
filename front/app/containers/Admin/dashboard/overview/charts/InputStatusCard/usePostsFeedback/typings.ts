import { ProjectId, Dates } from 'components/admin/GraphCards/typings';
import { LegendItem } from 'components/admin/Graphs/_components/Legend/typings';
import { XlsxData } from 'components/admin/ReportExportMenu';

export type QueryParameters = ProjectId & Dates;

// Hook return value
export interface PostFeedback {
  pieData: PieRow[];
  progressBarsData: ProgressBarsRow[];
  stackedBarsData: [StackedBarsRow];
  pieCenterValue: string;
  days: number;
  stackedBarColumns: string[];
  statusColorById: Record<string, string>;
  stackedBarPercentages: number[];
  stackedBarsLegendItems: LegendItem[];
  xlsxData: XlsxData;
}

interface PieRow {
  name: string;
  value: number;
  color: string;
}

interface ProgressBarsRow {
  name: string;
  label: string;
  value: number;
  total: number;
}

export type StackedBarsRow = Record<string, number>;
