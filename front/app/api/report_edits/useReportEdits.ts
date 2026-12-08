import { useQuery } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import fetcher from 'utils/cl-react-query/fetcher';

import reportEditsKeys from './keys';
import { ReportEdits, ReportEditsKeys } from './types';

const fetchReportEdits = (reportId: string) =>
  fetcher<ReportEdits>({ path: `/reports/${reportId}/edits`, action: 'get' });

// A report's version history, newest first. Fetched again on every mount: saves
// and AI runs add entries, and neither invalidates this list.
const useReportEdits = (reportId: string) =>
  useQuery<ReportEdits, CLErrors, ReportEdits, ReportEditsKeys>({
    queryKey: reportEditsKeys.list({ reportId }),
    queryFn: () => fetchReportEdits(reportId),
    refetchOnMount: 'always',
  });

export default useReportEdits;
