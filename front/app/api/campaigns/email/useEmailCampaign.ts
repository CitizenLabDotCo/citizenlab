import { useQuery } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import fetcher from 'utils/cl-react-query/fetcher';

import emailCampaignsKeys from './keys';
import { IEmailCampaign, EmailCampaignsKeys } from './types';
import { getLastCheckedAt } from './util';

const fetchEmailCampaign = ({ campaignId }: { campaignId: string }) =>
  fetcher<IEmailCampaign>({
    path: `/campaigns/${campaignId}`,
    action: 'get',
  });

const useEmailCampaign = (
  campaignId: string,
  { pollUntilSentBy }: { pollUntilSentBy?: number } = {}
) => {
  return useQuery<IEmailCampaign, CLErrors, IEmailCampaign, EmailCampaignsKeys>(
    {
      queryKey: emailCampaignsKeys.item({ campaignId }),
      queryFn: () => fetchEmailCampaign({ campaignId }),
      refetchInterval: ({ state }) =>
        pollUntilSentBy !== undefined &&
        state.data?.data.attributes.deliveries_count === 0 &&
        getLastCheckedAt(state) < pollUntilSentBy
          ? 10000
          : false,
    }
  );
};

export default useEmailCampaign;
