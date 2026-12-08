export type FirstSessionDateResponse = {
  data: {
    type: 'report_builder_data_units';
    // null from a back end that does not know this name: the front end is
    // released a few minutes before the back end.
    attributes:
      | [
          {
            count: number;
            min_dimension_date_created_date: string | null;
          }
        ]
      | null;
  };
};
