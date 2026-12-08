export type EmailDeliveriesResponse = {
  data: {
    type: 'report_builder_data_units';
    // null from a back end that does not know this name: the front end is
    // released a few minutes before the back end.
    attributes:
      | [
          [StatRow] | [],
          [StatRow] | [],
          [StatRow] | [],
          TimeSeriesResponseRow[] | []
        ]
      | null;
  };
};

interface StatRow {
  count: string | null;
  count_campaign_id?: string | null;
}

export interface TimeSeriesResponseRow {
  count: number;
  automated: boolean;
  first_dimension_date_sent_date?: string;
  first_dimension_date_sent_week?: string;
  first_dimension_date_sent_month?: string;
}
