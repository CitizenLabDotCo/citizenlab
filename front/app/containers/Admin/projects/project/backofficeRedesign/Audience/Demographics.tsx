import React, { useMemo, useState } from 'react';

import moment from 'moment';

import DashboardCard from 'design-system/DashboardCard';

import { useParticipationLive } from 'api/graph_data_units';
import usePhases from 'api/phases/usePhases';
import useUserCustomFields from 'api/user_custom_fields/useUserCustomFields';

import { WIDGET_TITLES } from 'containers/Admin/reporting/components/ReportBuilder/Widgets';
import { INPUT_TYPES } from 'containers/Admin/reporting/components/ReportBuilder/Widgets/ChartWidgets/DemographicsWidget/Settings';
import ParticipationChart from 'containers/Admin/reporting/components/ReportBuilder/Widgets/ChartWidgets/ParticipationWidget/ParticipationCard/Chart';
import { parseCombinedTimeSeries } from 'containers/Admin/reporting/components/ReportBuilder/Widgets/ChartWidgets/ParticipationWidget/useParticipation/parse/parseTimeSeries';

import Chart from 'components/admin/GraphCards/ParticipantsCard/Chart';
import useParticipants from 'components/admin/GraphCards/ParticipantsCard/useParticipants';
import participationMessages from 'components/admin/participation/messages';

import { useIntl } from 'utils/cl-intl';

import styles from './Audience.module.css';
import DemographicCard from './DemographicCard';
import PeriodControls from './PeriodControls';

interface Props {
  projectId: string;
}

const PARTICIPATION_TYPES = { inputs: true, comments: true, votes: false };

const Demographics = ({ projectId }: Props) => {
  const { formatMessage } = useIntl();
  const [startAt, setStartAt] = useState<string>();
  const [endAt, setEndAt] = useState<string>();

  const { data: phases } = usePhases(projectId);
  const { data: userFields } = useUserCustomFields({ inputTypes: INPUT_TYPES });
  const startAtMoment = startAt ? moment(startAt) : null;
  const endAtMoment = endAt ? moment(endAt) : null;
  const { timeSeries, currentResolution } = useParticipants({
    projectId,
    startAtMoment,
    endAtMoment,
    resolution: 'month',
  });

  // The live query: the report widget's hook only works inside the report
  // editor.
  const { data: participation } = useParticipationLive(
    { project_id: projectId, start_at: startAt, end_at: endAt },
    {}
  );
  const participationSeries = useMemo(
    () =>
      participation
        ? parseCombinedTimeSeries(
            participation.data.attributes,
            startAtMoment,
            endAtMoment,
            'month'
          )
        : null,
    // The moments are rebuilt each render; the dates they come from are stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [participation, startAt, endAt]
  );

  const hasIdeationPhase = phases?.data.some(
    (phase) => phase.attributes.participation_method === 'ideation'
  );

  return (
    <div className={styles.sections}>
      <PeriodControls
        startAt={startAt}
        endAt={endAt}
        onStartAtChange={setStartAt}
        onEndAtChange={setEndAt}
      />

      <DashboardCard
        title={formatMessage(participationMessages.participantsTimeline)}
      >
        <div className={styles.chart}>
          <Chart
            timeSeries={timeSeries}
            startAtMoment={startAtMoment}
            endAtMoment={endAtMoment}
            resolution={currentResolution}
            showParticipants
            showLegend={false}
          />
        </div>
      </DashboardCard>

      {userFields && userFields.data.length > 0 && (
        <div className={styles.cards}>
          {userFields.data.map((field) => (
            <DemographicCard
              key={field.id}
              projectId={projectId}
              field={field}
            />
          ))}
        </div>
      )}

      {/* Inputs and comments over time, as the old tab showed for ideation. */}
      {hasIdeationPhase && (
        <DashboardCard title={formatMessage(WIDGET_TITLES.ParticipationWidget)}>
          <div className={styles.chart}>
            <ParticipationChart
              timeSeries={participationSeries}
              startAtMoment={startAtMoment}
              endAtMoment={endAtMoment}
              resolution="month"
              participationTypes={PARTICIPATION_TYPES}
            />
          </div>
        </DashboardCard>
      )}
    </div>
  );
};

export default Demographics;
