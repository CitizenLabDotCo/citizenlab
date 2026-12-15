import { useInputStatusLive } from 'api/graph_data_units';

import useLocalize from 'hooks/useLocalize';

import { useIntl } from 'utils/cl-intl';

import {
  parsePieData,
  parseProgressBarsData,
  parseStackedBarsData,
  getPieCenterValue,
  getDays,
  getStatusColorById,
  parseStackedBarsPercentages,
  parseStackedBarsLegendItems,
  parseExcelData,
} from './parse';
import { getTranslations } from './translations';
import { QueryParameters } from './typings';
import { isEmptyResponse } from './utils';

export default function usePostsFeedback({
  projectId,
  startAtMoment,
  endAtMoment,
}: QueryParameters) {
  const { data } = useInputStatusLive({
    project_id: projectId,
    start_at: startAtMoment?.local().format('YYYY-MM-DD'),
    end_at: endAtMoment?.local().format('YYYY-MM-DD'),
  });
  const attributes = data?.data.attributes;

  const localize = useLocalize();
  const { formatMessage } = useIntl();

  if (!attributes || isEmptyResponse(attributes)) {
    return null;
  }
  const [feedbackRows, statusRows] = attributes;

  const feedbackRow = feedbackRows[0];

  const translations = getTranslations(formatMessage);

  const pieData = parsePieData(feedbackRow);
  const progressBarsData = parseProgressBarsData(feedbackRow, translations);

  const stackedBarsData = parseStackedBarsData(statusRows);

  const pieCenterValue = getPieCenterValue(feedbackRow);

  const days = getDays(feedbackRow);

  const statusColorById = getStatusColorById(statusRows);
  const stackedBarColumns = statusRows.map((row) => row['dimension_status.id']);
  const stackedBarPercentages = parseStackedBarsPercentages(statusRows);

  const stackedBarsLegendItems = parseStackedBarsLegendItems(
    statusRows,
    localize
  );

  const xlsxData = parseExcelData(
    feedbackRow,
    statusRows,
    stackedBarPercentages,
    translations,
    localize
  );

  const postsWithFeedback = {
    pieData,
    progressBarsData,
    stackedBarsData,
    pieCenterValue,
    days,
    stackedBarColumns,
    statusColorById,
    stackedBarPercentages,
    stackedBarsLegendItems,
    xlsxData,
  };

  return postsWithFeedback;
}
