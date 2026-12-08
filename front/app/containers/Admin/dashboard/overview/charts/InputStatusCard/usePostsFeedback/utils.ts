import { InputStatusResponse } from 'api/graph_data_units/responseTypes/InputStatusWidget';

type Attributes = NonNullable<InputStatusResponse['data']['attributes']>;

export const isEmptyResponse = ([feedbackRows, statusRows]: Attributes) => {
  const feedbackRow = feedbackRows[0];

  return (
    Object.values(feedbackRow).every((value) => value === null) ||
    statusRows.length === 0
  );
};
