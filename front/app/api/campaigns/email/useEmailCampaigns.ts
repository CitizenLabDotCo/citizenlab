import { useInfiniteQuery, InfiniteData } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import fetcher from 'utils/cl-react-query/fetcher';
import { getPageNumberFromUrl } from 'utils/paginationUtils';

import emailCampaignsKeys from './keys';
import {
  IEmailCampaignsData,
  EmailCampaignsQueryParameters,
  EmailCampaignsKeys,
} from './types';
import { getEmailCampaignsContextPath } from './util';

const fetchEmailCampaigns = (filters: EmailCampaignsQueryParameters) => {
  const {
    manual: manual,
    withoutCampaignNames: without_campaign_names,
    pageNumber,
    pageSize,
    context,
  } = filters;
  return fetcher<IEmailCampaignsData>({
    path: `/${getEmailCampaignsContextPath(context)}`,
    action: 'get',
    queryParams: {
      manual,
      channel: 'email',
      without_campaign_names,
      'page[number]': pageNumber || 1,
      'page[size]': pageSize || 20,
    },
  });
};

const useEmailCampaigns = (queryParams: EmailCampaignsQueryParameters) => {
  return useInfiniteQuery<
    IEmailCampaignsData,
    CLErrors,
    InfiniteData<IEmailCampaignsData>,
    EmailCampaignsKeys,
    number
  >({
    queryKey: emailCampaignsKeys.list(queryParams),
    queryFn: ({ pageParam }) =>
      fetchEmailCampaigns({ ...queryParams, pageNumber: pageParam }),
    initialPageParam: 1,
    // Overrides the app-wide staleTime of Infinity: open rates keep changing
    // after a send, and a send that timed out can finish after the list loaded.
    staleTime: 0,
    // Should still be needed for pagination in CustomEmails
    getNextPageParam: (lastPage) => {
      const hasNextPage = lastPage.links.next;
      const pageNumber = getPageNumberFromUrl(lastPage.links.self);

      return hasNextPage && pageNumber ? pageNumber + 1 : null;
    },
  });
};

export default useEmailCampaigns;
