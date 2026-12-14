import React from 'react';

import moment from 'moment';

import { useFirstSessionDateLive } from 'api/graph_data_units';

import { START_DATE_PAGEVIEW_AND_EXPANDED_SESSION_DATA_COLLECTION as LOWER_BOUND } from '../constants';

import VisitorsOverview from './VisitorsOverview';

const getDefaultStartDate = (firstSessionDate: string | null) => {
  if (!firstSessionDate) return moment(LOWER_BOUND);

  const defaultStartDate =
    new Date(firstSessionDate) > new Date(LOWER_BOUND)
      ? firstSessionDate
      : LOWER_BOUND;

  return moment(defaultStartDate);
};

const Visitors = () => {
  const { data: firstSession } = useFirstSessionDateLive();
  const rows = firstSession?.data.attributes;

  if (!rows) {
    return null;
  }

  const firstSessionDate = rows[0].min_dimension_date_created_date;

  return (
    <VisitorsOverview
      defaultStartDate={getDefaultStartDate(firstSessionDate)}
    />
  );
};

export default Visitors;
