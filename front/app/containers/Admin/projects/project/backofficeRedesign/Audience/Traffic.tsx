import React from 'react';

import usePhases from 'api/phases/usePhases';

import { START_DATE_PAGEVIEW_AND_EXPANDED_SESSION_DATA_COLLECTION as LOWER_BOUND } from 'containers/Admin/dashboard/constants';

import TrafficCharts from './TrafficCharts';

interface Props {
  projectId: string;
}

// Defaults to the project's run, as the old Traffic tab did.
const Traffic = ({ projectId }: Props) => {
  const { data: phases } = usePhases(projectId);
  if (!phases) return null;

  const firstStart = phases.data[0]?.attributes.start_at;
  const lastEnd = phases.data[phases.data.length - 1]?.attributes.end_at;

  return (
    <TrafficCharts
      projectId={projectId}
      defaultStartAt={
        firstStart && new Date(firstStart) > new Date(LOWER_BOUND)
          ? firstStart
          : LOWER_BOUND
      }
      defaultEndAt={lastEnd ?? undefined}
    />
  );
};

export default Traffic;
