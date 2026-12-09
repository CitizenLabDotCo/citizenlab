import {
  Dates,
  ProjectId,
  Resolution,
} from 'components/admin/GraphCards/typings';

export type QueryParameters = Dates & Resolution & ProjectId;

interface PreparedBaseRow {
  automated: number;
  custom: number;
}

export type PreparedTimeSeriesResponse = PreparedTimeSeriesResponseRow[];
export interface PreparedTimeSeriesResponseRow extends PreparedBaseRow {
  first_dimension_date_sent_date?: string;
  first_dimension_date_sent_week?: string;
  first_dimension_date_sent_month?: string;
}

// Hook return value
export interface TimeSeriesRow {
  /* Date format: YYYY-MM-DD */
  date: string;
  automated: number;
  custom: number;
}

export type TimeSeries = TimeSeriesRow[];

export interface Stats {
  total: string | null | undefined;
  custom: string | null | undefined;
  customCampaigns: string | null | undefined;
  automated: string | null | undefined;
  automatedCampaigns: string | null | undefined;
}
