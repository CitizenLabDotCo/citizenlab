import { useMutation, useQueryClient } from '@tanstack/react-query';

import fetcher from 'utils/cl-react-query/fetcher';

import emailCampaignsKeys from './keys';
import { IEmailCampaign, SendEmailCampaignError } from './types';

const sendEmailCampaign = async (id: string) =>
  fetcher<IEmailCampaign>({
    path: `/campaigns/${id}/send`,
    action: 'post',
    body: {},
  });

const useSendEmailCampaign = () => {
  const queryClient = useQueryClient();
  return useMutation<IEmailCampaign, SendEmailCampaignError, string>({
    mutationFn: sendEmailCampaign,
    // Also after an error: a send that timed out can still go through.
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: emailCampaignsKeys.all() });
    },
  });
};

export default useSendEmailCampaign;
