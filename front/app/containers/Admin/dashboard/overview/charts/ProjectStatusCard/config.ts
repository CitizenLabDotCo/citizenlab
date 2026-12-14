import { ProjectStatusParams } from 'api/graph_data_units/requestTypes';

import { formatCountValue } from 'components/admin/GraphCards/_utils/parse';

import { underscoreCase } from '../../../../../../components/admin/GraphCards/StatCard/useStatCard/parse';
import {
  StatCardData,
  StatCardProps,
  StatCardConfig,
} from '../../../../../../components/admin/GraphCards/StatCard/useStatCard/typings';

import messages from './messages';

// Type helps to keep this file and tests type safe although useStatCard returns a more generic object
export interface ProjectStatusCardLabels {
  projects: string;
  periodLabel: string;
  totalProjects: string;
  totalProjectsToolTip: string;
  active: string;
  activeToolTip: string;
  archived: string;
  finished: string;
  finishedToolTip: string;
  draftProjects: string;
}

export const projectStatusConfig: StatCardConfig = {
  // Pass in the messages object
  messages,

  // Card title
  title: messages.projects,

  // Create the data object
  dataParser: (responseData, labels: ProjectStatusCardLabels): StatCardData => {
    // Upcoming is not available if 3 stat arrays are not returned
    let total;
    let active;
    let archived;
    let finished;
    let draft;
    if (responseData.length === 5) {
      [total, active, archived, finished, draft] = responseData;
    } else {
      [archived, finished] = responseData;
    }

    const cardData: StatCardData = {
      cardTitle: labels.projects,
      fileName: underscoreCase(labels.projects),
      stats: [],
    };
    total &&
      cardData.stats.push({
        label: labels.totalProjects,
        value: formatCountValue(total[0].count),
        toolTip: labels.totalProjectsToolTip,
      });
    active &&
      cardData.stats.push({
        label: labels.active,
        value: formatCountValue(active[0].count),
        toolTip: labels.activeToolTip,
      });
    cardData.stats.push({
      label: labels.archived,
      value: formatCountValue(archived[0].count),
    });
    cardData.stats.push({
      label: labels.finished,
      value: formatCountValue(finished[0].count),
      toolTip: labels.finishedToolTip,
    });
    draft &&
      cardData.stats.push({
        label: labels.draftProjects,
        value: formatCountValue(draft[0].count),
        display: 'corner',
      });

    return cardData;
  },

  // Named query and its props. Within a date range the back end returns only
  // the archived and finished counts.
  queryHandler: ({
    projectId,
    startAtMoment,
    endAtMoment,
  }: StatCardProps): ProjectStatusParams => ({
    resolved_name: 'ProjectStatusWidget',
    props: {
      project_id: projectId,
      start_at: startAtMoment?.local().format('YYYY-MM-DD'),
      end_at: endAtMoment?.local().format('YYYY-MM-DD'),
    },
  }),
};
