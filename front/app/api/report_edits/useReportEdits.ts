import { InfiniteData, useInfiniteQuery } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import fetcher from 'utils/cl-react-query/fetcher';
import { getPageNumberFromUrl } from 'utils/paginationUtils';

import reportEditsKeys from './keys';
import { ReportEdits, ReportEditsKeys } from './types';

const PAGE_SIZE = 20;

const fetchReportEdits = (reportId: string, pageNumber: number) =>
  fetcher<ReportEdits>({
    path: `/reports/${reportId}/edits`,
    action: 'get',
    queryParams: { 'page[number]': pageNumber, 'page[size]': PAGE_SIZE },
  });

// A report's version history, newest first, a page at a time. Fetched again on
// every mount: saves and AI runs add entries, and neither invalidates this list.
const useReportEdits = (reportId: string) =>
  useInfiniteQuery<
    ReportEdits,
    CLErrors,
    InfiniteData<ReportEdits>,
    ReportEditsKeys,
    number
  >({
    queryKey: reportEditsKeys.list({ reportId }),
    queryFn: ({ pageParam }) => fetchReportEdits(reportId, pageParam),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const pageNumber = getPageNumberFromUrl(lastPage.links.self);
      return lastPage.links.next && pageNumber ? pageNumber + 1 : null;
    },
    refetchOnMount: 'always',
  });

export default useReportEdits;
