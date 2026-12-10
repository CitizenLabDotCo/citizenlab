import moment from 'moment';

import { EventsParams } from 'api/graph_data_units/requestTypes';

import { formatCountValue } from 'components/admin/GraphCards/_utils/parse';

import { underscoreCase } from '../../../../../../components/admin/GraphCards/StatCard/useStatCard/parse';
import {
  StatCardData,
  StatCardProps,
  StatCardConfig,
} from '../../../../../../components/admin/GraphCards/StatCard/useStatCard/typings';

import messages from './messages';

// Type helps to keep this file and tests type safe although useStatCard returns a more generic object
export interface EventsCardLabels {
  events: string;
  periodLabel: string;
  totalEvents: string;
  upcoming: string;
  completed: string;
}

export const eventsConfig: StatCardConfig = {
  // Pass in the messages object
  messages,

  // Card title
  title: messages.events,

  // Create the data object
  dataParser: (responseData, labels: EventsCardLabels): StatCardData => {
    // Upcoming is not available if 3 stat arrays are not returned
    let total;
    let upcoming;
    let completed;
    if (responseData.length === 3) {
      [total, upcoming, completed] = responseData;
    } else {
      [total, completed] = responseData;
    }

    const cardData: StatCardData = {
      cardTitle: labels.events,
      fileName: underscoreCase(labels.events),
      stats: [],
    };
    cardData.stats.push({
      label: labels.totalEvents,
      value: formatCountValue(total[0].count),
    });
    upcoming &&
      cardData.stats.push({
        label: labels.upcoming,
        value: formatCountValue(upcoming[0].count),
      });
    cardData.stats.push({
      label: labels.completed,
      value: formatCountValue(completed[0].count),
    });

    return cardData;
  },

  // Named query and its props. Within a date range the back end leaves out the
  // upcoming count.
  queryHandler: ({
    projectId,
    startAtMoment,
    endAtMoment,
  }: StatCardProps): EventsParams => {
    const startAt = startAtMoment?.local().format('YYYY-MM-DD');
    const endAt = endAtMoment?.local().format('YYYY-MM-DD');

    const today = moment().format('YYYY-MM-DD');
    const wayPast = moment().set('year', 2010).format('YYYY-MM-DD');
    const wayForward = moment().set('year', 2030).format('YYYY-MM-DD');

    return {
      resolved_name: 'EventsStatsWidget',
      props: {
        project_id: projectId,
        start_at: startAt,
        end_at: endAt,
        upcoming_start_at: today,
        upcoming_end_at: wayForward,
        completed_start_at: startAt ?? wayPast,
        completed_end_at: endAt ?? today,
      },
    };
  },
};
