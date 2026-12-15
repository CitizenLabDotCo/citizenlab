export type EmailDeliveriesResponse = {
  data: {
    type: 'report_builder_data_units';
    attributes: [
      [StatRow] | [],
      [StatRow] | [],
      [StatRow] | [],
      TimeSeriesResponseRow[] | []
    ];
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
