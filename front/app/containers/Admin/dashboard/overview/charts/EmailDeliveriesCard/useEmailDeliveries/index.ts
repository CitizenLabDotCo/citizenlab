import { useState } from 'react';

import { useEmailDeliveriesLive } from 'api/graph_data_units';

import { useIntl } from 'utils/cl-intl';

import {
  parseStats,
  parseTimeSeries,
  mergeTimeSeries,
  parseExcelData,
} from './parse';
import { getTranslations } from './translations';
import { QueryParameters } from './typings';

export default function useEmailDeliveriesData({
  startAtMoment,
  endAtMoment,
  resolution,
  projectId,
}: QueryParameters) {
  const { formatMessage } = useIntl();
  const [currentResolution, setCurrentResolution] = useState(resolution);

  const { data } = useEmailDeliveriesLive(
    {
      project_id: projectId,
      start_at: startAtMoment?.local().format('YYYY-MM-DD'),
      end_at: endAtMoment?.local().format('YYYY-MM-DD'),
      resolution,
    },
    { onSuccess: () => setCurrentResolution(resolution) }
  );
  const attributes = data?.data.attributes;

  const translations = getTranslations(formatMessage);
  const stats = attributes ? parseStats(attributes) : null;
  const preparedTimeSeries =
    attributes && mergeTimeSeries(attributes[3], currentResolution);
  const timeSeries = preparedTimeSeries
    ? parseTimeSeries(
        preparedTimeSeries,
        startAtMoment,
        endAtMoment,
        currentResolution
      )
    : null;
  const xlsxData = stats
    ? parseExcelData(stats, timeSeries, translations)
    : null;

  return { currentResolution, stats, timeSeries, xlsxData };
}
