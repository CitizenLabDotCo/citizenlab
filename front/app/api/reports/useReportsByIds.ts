import { useQueries, UseQueryOptions } from '@tanstack/react-query';

import reportsKeys from './keys';
import { ReportResponse } from './types';
import { fetchReport } from './useReport';

type ReportsByIdsReturnType = UseQueryOptions<ReportResponse>[];

const useReportsByIds = (ids: string[]) => {
  const queries = ids.map((id) => ({
    queryKey: reportsKeys.item({ id }),
    queryFn: () => fetchReport(id),
  }));

  return useQueries<ReportsByIdsReturnType>({ queries });
};

export default useReportsByIds;
