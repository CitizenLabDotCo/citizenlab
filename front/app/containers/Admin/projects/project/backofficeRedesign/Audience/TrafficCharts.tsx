import React, { useMemo, useState } from 'react';

import moment from 'moment';

import DashboardCard from 'design-system/DashboardCard';
import StatTile from 'design-system/StatTile';
import Text from 'design-system/Text';

import useAppConfiguration from 'api/app_configuration/useAppConfiguration';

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
import ShareCard from './ShareCard';

interface Props {
  projectId: string;
  defaultStartAt?: string;
  defaultEndAt?: string;
}

const TrafficCharts = ({ projectId, defaultStartAt, defaultEndAt }: Props) => {
  const { formatMessage } = useIntl();
  const { data: appConfig } = useAppConfiguration();
  const [startAt, setStartAt] = useState(defaultStartAt);
  const [endAt, setEndAt] = useState(defaultEndAt);
  const [resolution, setResolution] = useState<IResolution>('month');

  const startAtMoment = useMemo(
    () => (startAt ? moment(startAt) : null),
    [startAt]
  );
  const endAtMoment = useMemo(() => (endAt ? moment(endAt) : null), [endAt]);
  const query = { projectId, startAtMoment, endAtMoment, resolution };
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
        <ShareCard
          title={formatMessage(sourcesMessages.visitorsTrafficSources)}
          rows={sources ?? undefined}
          noData={noData}
        />
        <ShareCard
          title={formatMessage(languageMessages.title)}
          rows={languages ?? undefined}
          noData={noData}
        />
        <ShareCard
          title={formatMessage(deviceMessages.title)}
          rows={devices ?? undefined}
          noData={noData}
        />
      </div>
    </div>
  );
};

export default TrafficCharts;
