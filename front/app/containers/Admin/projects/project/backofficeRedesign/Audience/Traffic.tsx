import React, { useState } from 'react';

import moment from 'moment';

import BarRow from 'design-system/BarRow';
import DashboardCard from 'design-system/DashboardCard';
import EmptyState from 'design-system/EmptyState';
import StatTile from 'design-system/StatTile';
import Text from 'design-system/Text';

import useAppConfiguration from 'api/app_configuration/useAppConfiguration';
import usePhases from 'api/phases/usePhases';

import { START_DATE_PAGEVIEW_AND_EXPANDED_SESSION_DATA_COLLECTION as LOWER_BOUND } from 'containers/Admin/dashboard/constants';
import trafficMessages from 'containers/Admin/projects/project/traffic/messages';
import chartMessages from 'containers/Admin/reporting/components/ReportBuilder/Widgets/ChartWidgets/messages';

import deviceMessages from 'components/admin/GraphCards/DeviceTypesCard/messages';
import useDeviceTypes from 'components/admin/GraphCards/DeviceTypesCard/useDeviceTypes';
import VisitorsChart from 'components/admin/GraphCards/VisitorsCard/Chart';
import visitorsMessages from 'components/admin/GraphCards/VisitorsCard/messages';
import useVisitors from 'components/admin/GraphCards/VisitorsCard/useVisitors';
import languageMessages from 'components/admin/GraphCards/VisitorsLanguageCard/messages';
import useVisitorLanguages from 'components/admin/GraphCards/VisitorsLanguageCard/useVisitorLanguages';
import sourcesMessages from 'components/admin/GraphCards/VisitorsTrafficSourcesCard/messages';
import useVisitorReferrerTypes from 'components/admin/GraphCards/VisitorsTrafficSourcesCard/useVisitorReferrerTypes';
import { IResolution } from 'components/admin/ResolutionControl';

import { useIntl } from 'utils/cl-intl';

import styles from './Audience.module.css';
import PeriodControls from './PeriodControls';

type ShareRow = {
  name: string;
  value: number;
  percentage: number;
  color: string;
};

interface Props {
  projectId: string;
}

const Shares = ({
  title,
  rows,
  noData,
}: {
  title: string;
  rows?: ShareRow[];
  noData: string;
}) => (
  <DashboardCard title={title}>
    {rows && rows.length === 0 ? (
      <EmptyState context="card">{noData}</EmptyState>
    ) : (
      <div className={styles.bars}>
        {rows?.map((row) => (
          <BarRow
            key={row.name}
            label={row.name}
            value={`${row.percentage}% · ${row.value}`}
            share={row.percentage / 100}
            color={row.color}
          />
        ))}
      </div>
    )}
  </DashboardCard>
);

const TrafficCharts = ({
  projectId,
  defaultStartAt,
  defaultEndAt,
}: Props & { defaultStartAt?: string; defaultEndAt?: string }) => {
  const { formatMessage } = useIntl();
  const { data: appConfig } = useAppConfiguration();
  const [startAt, setStartAt] = useState(defaultStartAt);
  const [endAt, setEndAt] = useState(defaultEndAt);
  const [resolution, setResolution] = useState<IResolution>('month');

  const query = {
    projectId,
    startAtMoment: startAt ? moment(startAt) : null,
    endAtMoment: endAt ? moment(endAt) : null,
    resolution,
  };
  const { stats, timeSeries, currentResolution } = useVisitors(query);
  const { pieData: sources } = useVisitorReferrerTypes(query);
  const { pieData: languages } = useVisitorLanguages(query);
  const { pieData: devices } = useDeviceTypes(query);

  // Sites made before this date have no visitor data from before it.
  const showDataNote =
    appConfig && appConfig.data.attributes.created_at < '2024-12-01T00:00:00Z';

  const noData = formatMessage(chartMessages.noData);

  const tiles = [
    { label: visitorsMessages.visitors, stat: stats?.visitors },
    { label: visitorsMessages.visits, stat: stats?.visits },
    { label: visitorsMessages.visitDuration, stat: stats?.visitDuration },
    { label: visitorsMessages.pageViews, stat: stats?.pageViews },
  ];

  return (
    <div className={styles.sections}>
      <PeriodControls
        startAt={startAt}
        endAt={endAt}
        onStartAtChange={setStartAt}
        onEndAtChange={setEndAt}
        resolution={resolution}
        onResolutionChange={setResolution}
      />
      {showDataNote && (
        <Text variant="small" tone="secondary">
          {formatMessage(trafficMessages.visitorDataBanner)}
        </Text>
      )}

      <div className={styles.tiles}>
        {tiles.map(({ label, stat }) => (
          <StatTile
            key={label.id}
            label={formatMessage(label)}
            value={stat?.value ?? '-'}
          />
        ))}
      </div>

      <DashboardCard title={formatMessage(visitorsMessages.visitors)}>
        <div className={styles.chart}>
          <VisitorsChart
            timeSeries={timeSeries}
            startAtMoment={query.startAtMoment}
            endAtMoment={query.endAtMoment}
            resolution={currentResolution}
          />
        </div>
      </DashboardCard>

      <div className={styles.triple}>
        <Shares
          title={formatMessage(sourcesMessages.visitorsTrafficSources)}
          rows={sources ?? undefined}
          noData={noData}
        />
        <Shares
          title={formatMessage(languageMessages.title)}
          rows={languages ?? undefined}
          noData={noData}
        />
        <Shares
          title={formatMessage(deviceMessages.title)}
          rows={devices ?? undefined}
          noData={noData}
        />
      </div>
    </div>
  );
};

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
