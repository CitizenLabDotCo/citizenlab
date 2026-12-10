export type FirstSessionDateResponse = {
  data: {
    type: 'report_builder_data_units';
    attributes: [
      {
        count: number;
        min_dimension_date_created_date: string | null;
      }
    ];
  };
};
