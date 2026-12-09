import { InvitationsParams } from 'api/graph_data_units/requestTypes';

import { formatCountValue } from 'components/admin/GraphCards/_utils/parse';
import { getComparedPeriod } from 'components/admin/GraphCards/_utils/query';

import { underscoreCase } from '../../../../../../components/admin/GraphCards/StatCard/useStatCard/parse';
import {
  StatCardData,
  StatCardProps,
  StatCardConfig,
} from '../../../../../../components/admin/GraphCards/StatCard/useStatCard/typings';

import messages from './messages';

// Type helps to keep this file and tests type safe although useStatCard returns a more generic object
export interface InvitationsCardLabels {
  invitations: string;
  periodLabel: string;
  totalInvites: string;
  pending: string;
  accepted: string;
}

export const invitationsConfig: StatCardConfig = {
  // Pass in the messages object
  messages,

  // Card title
  title: messages.invitations,

  // Create the data object
  dataParser: (
    responseData,
    labels: InvitationsCardLabels,
    projectId
  ): StatCardData => {
    // Cannot filter by project ID on invitations, so set all responses to zero
    if (projectId) {
      // eslint-disable-next-line no-param-reassign
      responseData = responseData.map(() => {
        return [{ count: 0 }];
      });
    }

    // Pending stat is not available if 5 stat arrays are not returned
    let total;
    let totalPeriod;
    let pending;
    let accepted;
    let acceptedPeriod;
    if (responseData.length === 5) {
      [total, totalPeriod, pending, accepted, acceptedPeriod] = responseData;
    } else {
      [total, totalPeriod, accepted, acceptedPeriod] = responseData;
    }

    const cardData: StatCardData = {
      cardTitle: labels.invitations,
      fileName: underscoreCase(labels.invitations),
      periodLabel: labels.periodLabel,
      stats: [],
    };
    cardData.stats.push({
      label: labels.totalInvites,
      value: formatCountValue(total[0].count),
      lastPeriod: formatCountValue(totalPeriod[0].count),
    });
    pending &&
      cardData.stats.push({
        label: labels.pending,
        value: formatCountValue(pending[0].count),
      });
    cardData.stats.push({
      label: labels.accepted,
      value: formatCountValue(accepted[0].count),
      lastPeriod: formatCountValue(acceptedPeriod[0].count),
    });

    return cardData;
  },

  // Named query and its props. Invitations have no project, so no project id is
  // sent. Within a date range the back end leaves out the pending count.
  queryHandler: ({
    startAtMoment,
    endAtMoment,
    resolution,
  }: StatCardProps): InvitationsParams => ({
    resolved_name: 'InvitationsWidget',
    props: {
      start_at: startAtMoment?.local().format('YYYY-MM-DD'),
      end_at: endAtMoment?.local().format('YYYY-MM-DD'),
      ...getComparedPeriod(resolution),
    },
  }),
};
