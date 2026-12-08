import { Multiloc } from 'typings';

export interface FeedbackRow {
  sum_feedback_none: number;
  sum_feedback_official: number;
  sum_feedback_status_change: number;
  avg_feedback_time_taken: number;
}

export interface StatusRow {
  count: number;
  'dimension_status.id': string;
  first_dimension_status_title_multiloc: Multiloc;
  first_dimension_status_color: string;
}

export type InputStatusResponse = {
  data: {
    type: 'report_builder_data_units';
    // null from a back end that does not know this name: the front end is
    // released a few minutes before the back end.
    attributes: [[FeedbackRow], StatusRow[]] | null;
  };
};
