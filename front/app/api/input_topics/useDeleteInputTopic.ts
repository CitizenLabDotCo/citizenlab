import { useMutation, useQueryClient } from '@tanstack/react-query';

import ideasKeys from 'api/ideas/keys';
import ideaFilterCountsKeys from 'api/ideas_filter_counts/keys';

import fetcher from 'utils/cl-react-query/fetcher';

import inputTopicsKeys from './keys';

type DeleteInputTopicParams = {
  projectId: string;
  id: string;
  // Sent as the page closes: the request must outlive it.
  keepalive?: boolean;
};

const deleteInputTopic = ({ id, keepalive }: DeleteInputTopicParams) =>
  fetcher({
    path: `/input_topics/${id}`,
    action: 'delete',
    keepalive,
  });

const useDeleteInputTopic = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteInputTopic,
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: inputTopicsKeys.list({ projectId: variables.projectId }),
      });
      // The tag goes off its inputs too.
      queryClient.invalidateQueries({ queryKey: ideasKeys.lists() });
      queryClient.invalidateQueries({ queryKey: ideasKeys.items() });
      queryClient.invalidateQueries({ queryKey: ideaFilterCountsKeys.items() });
    },
  });
};

export default useDeleteInputTopic;
