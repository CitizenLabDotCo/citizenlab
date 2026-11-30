import { useQuery } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import { IJobs } from 'api/jobs/types';

import fetcher from 'utils/cl-react-query/fetcher';

import reportGenerationKeys from './keys';
import { isReportGenerationInProgress } from './util';

export const REPORT_GENERATION_JOB_TYPE = 'ReportBuilder::GenerateReportJob';

// A run is tracked against the report it writes. A project or a phase can have
// several reports, and a run on one of them is not a run on the others.
const REPORT_CONTEXT_TYPE = 'ReportBuilder::Report';

const fetchReportGenerationJobs = (reportId?: string): Promise<IJobs> =>
  fetcher<IJobs>({
    path: '/jobs',
    action: 'get',
    queryParams: {
      context_type: REPORT_CONTEXT_TYPE,
      context_id: reportId,
      root_job_type: REPORT_GENERATION_JOB_TYPE,
    },
  });

// Polls the tracker of the report composition job (the newest tracker, data[0], is
// the relevant one). Polling stops once no job is in progress, and resumes when the
// generate mutation invalidates the query. Because the progress lives on the server,
// reloading the page picks up an ongoing run.
const useReportGenerationJob = (
  reportId: string | undefined,
  { enabled }: { enabled: boolean }
) =>
  useQuery<IJobs, CLErrors>({
    queryKey: reportGenerationKeys.list({ reportId }),
    queryFn: () => fetchReportGenerationJobs(reportId),
    enabled: enabled && !!reportId,
    refetchInterval: ({ state }) => {
      const data = state.data;
      if (!data || data.data.length === 0) return false;

      // A composition is minutes of model calls, so poll slowly.
      return isReportGenerationInProgress(data.data[0]) ? 3000 : false;
    },
  });

export default useReportGenerationJob;
