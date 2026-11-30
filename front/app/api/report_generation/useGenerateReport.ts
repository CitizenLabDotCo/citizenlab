import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import { IJob } from 'api/jobs/types';

import fetcher from 'utils/cl-react-query/fetcher';

import reportGenerationKeys from './keys';

type GenerateParams = {
  reportId: string;
};

// Starts the background composition job (409 if one is already running).
// Track it with useReportGenerationJob.
const generateReport = ({ reportId }: GenerateParams) =>
  fetcher<IJob>({
    path: `/reports/${reportId}/generate`,
    action: 'post',
    body: {},
  });

const useGenerateReport = () => {
  const queryClient = useQueryClient();

  return useMutation<IJob, CLErrors, GenerateParams>({
    mutationFn: generateReport,
    // Kicks the poll into action — also on a 409, to show the running job. Returned,
    // so the mutation is pending until the poll has the job: in between, a report
    // without content and without a run looks like one whose run failed.
    onSettled: (_data, _error, { reportId }) =>
      queryClient.invalidateQueries({
        queryKey: reportGenerationKeys.list({ reportId }),
      }),
  });
};

export default useGenerateReport;
