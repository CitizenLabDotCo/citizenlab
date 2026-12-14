import React from 'react';

import {
  Box,
  Text,
  colors,
  stylingConsts,
} from '@citizenlab/cl2-component-library';

import { BlockExplanation } from 'api/custom_blocks/types';
import useReportingData from 'api/reporting_queries/useReportingData';
import useReport from 'api/reports/useReport';

import useLocalize from 'hooks/useLocalize';

import { useReportContext } from 'containers/Admin/reporting/context/ReportContext';

import { FormattedMessage, useIntl } from 'utils/cl-intl';

import messages from '../messages';
import { useBlockData } from '../runtime/BlockDataContext';

import DataSource, { linksToScreen } from './DataSource';

interface Props {
  explanation?: BlockExplanation;
  dataSources: string[];
  createdAt: string;
  /** The chart's first query, to read back when its numbers were taken. */
  query?: string;
}

// Where a chart's numbers come from, for the admin deciding whether to trust it.
// The explanation is written when the chart is authored, because what a query
// counts — people or actions, which week a Monday belongs to — cannot be read
// back off the SQL.
const DataTab = ({ explanation, dataSources, createdAt, query }: Props) => {
  const { formatDate } = useIntl();
  const localize = useLocalize();

  // A phase report reaches its project through the phase; a report about a whole
  // project carries it directly.
  const { projectId: phaseProjectId, reportId } = useReportContext();
  const { data: report } = useReport(reportId);
  const projectId =
    phaseProjectId ?? report?.data.relationships.project?.data?.id;

  // The chart has already asked this, and the answer is cached under the same
  // query and layout, so reading when it was taken costs no second request.
  const { layoutId } = useBlockData();
  const { data: answer } = useReportingData({ query: query ?? '', layoutId });

  return (
    <Box>
      {explanation && (
        <>
          <Text fontWeight="bold" m="0" mb="4px">
            <FormattedMessage {...messages.whatsIncluded} />
          </Text>
          <Text m="0">{localize(explanation.included)}</Text>

          <Text fontWeight="bold" m="0" mt="20px" mb="4px">
            <FormattedMessage {...messages.howItsCalculated} />
          </Text>
          <Text m="0">{localize(explanation.calculation)}</Text>

          {explanation.caveat && (
            <Box
              mt="12px"
              p="10px 12px"
              bgColor={colors.grey100}
              borderRadius={stylingConsts.borderRadius}
            >
              <Text variant="bodyS" color="textSecondary" m="0">
                {localize(explanation.caveat)}
              </Text>
            </Box>
          )}
        </>
      )}

      {dataSources.length > 0 && (
        <>
          <Box
            display="flex"
            justifyContent="space-between"
            alignItems="baseline"
            mt="24px"
            mb="12px"
          >
            <Text fontWeight="semi-bold" m="0">
              <FormattedMessage {...messages.sources} />
            </Text>
            <Text variant="bodyS" color="textSecondary" m="0">
              <FormattedMessage
                {...messages.sourceCount}
                values={{ count: dataSources.length }}
              />
            </Text>
          </Box>
          <Box display="flex" flexDirection="column" gap="16px">
            {dataSources.map((table) => (
              <DataSource key={table} table={table} projectId={projectId} />
            ))}
          </Box>
        </>
      )}

      <Text variant="bodyS" color="textSecondary" m="0" mt="24px">
        <FormattedMessage
          {...messages.numbersTakenOn}
          values={{
            date: formatDate(answer?.executed_at ?? createdAt, {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            }),
          }}
        />{' '}
        {dataSources.some((table) => linksToScreen(table, projectId)) && (
          <FormattedMessage {...messages.linkedScreensAreLive2} />
        )}
      </Text>
    </Box>
  );
};

export default DataTab;
